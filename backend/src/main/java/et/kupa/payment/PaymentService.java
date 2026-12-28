package et.kupa.payment;

import java.time.Instant;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import et.kupa.common.ApiException;
import et.kupa.equb.Equb;
import et.kupa.equb.EqubAccess;
import et.kupa.equb.Membership;
import et.kupa.equb.MembershipRepository;
import et.kupa.equb.Round;
import et.kupa.equb.RoundRepository;

/** Records what members say they paid. No money moves through Kupa. */
@Service
public class PaymentService {
    public record Event(Long actorId, Payment.Status action, String note, Instant at) {
    }

    public record View(Long id, Long userId, long amountSantim, Payment.Method method, String reference,
            Payment.Status status, List<Event> events) {
    }

    private final PaymentRepository payments;
    private final PaymentEventRepository events;
    private final RoundRepository rounds;
    private final MembershipRepository memberships;
    private final EqubAccess access;

    PaymentService(PaymentRepository payments, PaymentEventRepository events, RoundRepository rounds,
            MembershipRepository memberships, EqubAccess access) {
        this.payments = payments;
        this.events = events;
        this.rounds = rounds;
        this.memberships = memberships;
        this.access = access;
    }

    /** A member's own record waits for the collector. A record made by the collector is confirmed at once. */
    @Transactional
    public View record(Long roundId, Long actorId, Long payerId, Payment.Method method, String reference) {
        Equb equb = access.lockAsMember(rounds.equbIdOf(roundId).orElseThrow(() -> ApiException.notFound("Round")),
                actorId);
        requireOpen(roundId);
        Long payer = payerId == null ? actorId : payerId;
        boolean collector = equb.collectorId.equals(actorId);
        if (!collector && !payer.equals(actorId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the collector can record for someone else");
        }
        memberships.findByEqubIdAndUserId(equb.id, payer)
                .filter(m -> m.status == Membership.Status.APPROVED)
                .orElseThrow(() -> ApiException.notFound("Member"));
        if (payments.existsByRoundIdAndUserIdAndStatusIn(roundId, payer,
                List.of(Payment.Status.SUBMITTED, Payment.Status.CONFIRMED))) {
            throw ApiException.conflict("A payment is already recorded for this round");
        }
        Payment payment = new Payment();
        payment.roundId = roundId;
        payment.userId = payer;
        payment.amountSantim = equb.amountSantim;
        payment.method = method;
        payment.reference = reference;
        payment.status = collector ? Payment.Status.CONFIRMED : Payment.Status.SUBMITTED;
        payments.save(payment);
        log(payment, actorId, null);
        return view(payment, events.findByPaymentIdInOrderById(List.of(payment.id)));
    }

    @Transactional
    public void confirm(Long paymentId, Long actorId) {
        move(paymentId, actorId, Payment.Status.SUBMITTED, Payment.Status.CONFIRMED, null);
    }

    @Transactional
    public void reject(Long paymentId, Long actorId, String note) {
        move(paymentId, actorId, Payment.Status.SUBMITTED, Payment.Status.REJECTED, note);
    }

    /** Corrects a confirmation made by mistake, before the draw. */
    @Transactional
    public void reverse(Long paymentId, Long actorId, String note) {
        move(paymentId, actorId, Payment.Status.CONFIRMED, Payment.Status.REVERSED, note);
    }

    @Transactional(readOnly = true)
    public List<View> list(Long roundId, Long userId) {
        access.asMember(rounds.equbIdOf(roundId).orElseThrow(() -> ApiException.notFound("Round")), userId);
        List<Payment> found = payments.findByRoundIdOrderById(roundId);
        List<PaymentEvent> log = events.findByPaymentIdInOrderById(found.stream().map(p -> p.id).toList());
        return found.stream()
                .map(p -> view(p, log.stream().filter(e -> e.paymentId.equals(p.id)).toList()))
                .toList();
    }

    private void move(Long paymentId, Long actorId, Payment.Status from, Payment.Status to, String note) {
        access.lockAsCollector(payments.equbIdOf(paymentId).orElseThrow(() -> ApiException.notFound("Payment")),
                actorId);
        Payment payment = payments.findById(paymentId).orElseThrow();
        requireOpen(payment.roundId);
        if (payment.status != from) {
            throw ApiException.conflict("Payment is " + payment.status);
        }
        payment.status = to;
        log(payment, actorId, note);
    }

    private void requireOpen(Long roundId) {
        if (rounds.findById(roundId).orElseThrow().status != Round.Status.OPEN) {
            throw ApiException.conflict("This round is already drawn");
        }
    }

    private void log(Payment payment, Long actorId, String note) {
        PaymentEvent event = new PaymentEvent();
        event.paymentId = payment.id;
        event.actorId = actorId;
        event.action = payment.status;
        event.note = note;
        event.at = Instant.now();
        events.save(event);
    }

    private static View view(Payment p, List<PaymentEvent> log) {
        return new View(p.id, p.userId, p.amountSantim, p.method, p.reference, p.status,
                log.stream().map(e -> new Event(e.actorId, e.action, e.note, e.at)).toList());
    }
}
