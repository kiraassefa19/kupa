package et.kupa.draw;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import et.kupa.common.ApiException;
import et.kupa.equb.Equb;
import et.kupa.equb.EqubAccess;
import et.kupa.equb.EqubService;
import et.kupa.equb.Membership;
import et.kupa.equb.MembershipRepository;
import et.kupa.equb.Round;
import et.kupa.equb.RoundRepository;
import et.kupa.payment.Payment;
import et.kupa.payment.PaymentRepository;

@Service
public class DrawService {
    public record Result(int round, LocalDate dueDate, Long winnerId, List<Long> eligibleIds, Instant at) {
    }

    private final SecureRandom random = new SecureRandom();
    private final DrawRepository draws;
    private final RoundRepository rounds;
    private final MembershipRepository memberships;
    private final PaymentRepository payments;
    private final EqubAccess access;
    private final EqubService equbs;

    DrawService(DrawRepository draws, RoundRepository rounds, MembershipRepository memberships,
            PaymentRepository payments, EqubAccess access, EqubService equbs) {
        this.draws = draws;
        this.rounds = rounds;
        this.memberships = memberships;
        this.payments = payments;
        this.access = access;
        this.equbs = equbs;
    }

    /** Picks the winner once, among members who have not received yet, and opens the next round. */
    @Transactional
    public Result draw(Long roundId, Long userId) {
        Long equbId = rounds.equbIdOf(roundId).orElseThrow(() -> ApiException.notFound("Round"));
        Equb equb = access.lockAsCollector(equbId, userId);
        Round round = rounds.findById(roundId).orElseThrow();
        if (round.status != Round.Status.OPEN) {
            throw ApiException.conflict("This round is already drawn");
        }
        long confirmed = payments.countByRoundIdAndStatus(roundId, Payment.Status.CONFIRMED);
        if (confirmed != equb.size) {
            throw ApiException.conflict("Only %d of %d payments are confirmed".formatted(confirmed, equb.size));
        }
        List<Membership> eligible = memberships.findByEqubIdOrderById(equbId).stream()
                .filter(m -> m.status == Membership.Status.APPROVED && m.receivedRound == null)
                .toList();
        Membership winner = eligible.get(random.nextInt(eligible.size()));

        Draw draw = new Draw();
        draw.roundId = roundId;
        draw.eligibleIds = eligible.stream().map(m -> m.userId.toString()).collect(Collectors.joining(","));
        draw.winnerId = winner.userId;
        draw.at = Instant.now();
        draws.save(draw);

        winner.receivedRound = round.number;
        round.status = Round.Status.DRAWN;
        if (eligible.size() == 1) {
            equb.status = Equb.Status.COMPLETED;
        } else {
            equbs.openRound(equbId, round.number + 1, equb.period.next(round.dueDate));
        }
        return result(draw, round);
    }

    @Transactional(readOnly = true)
    public List<Result> history(Long equbId, Long userId) {
        access.asMember(equbId, userId);
        List<Round> all = rounds.findByEqubIdOrderByNumber(equbId);
        return draws.findByEqubId(equbId).stream()
                .map(d -> result(d, all.stream().filter(r -> r.id.equals(d.roundId)).findFirst().orElseThrow()))
                .toList();
    }

    private static Result result(Draw d, Round r) {
        return new Result(r.number, r.dueDate, d.winnerId,
                Arrays.stream(d.eligibleIds.split(",")).map(Long::valueOf).toList(), d.at);
    }
}
