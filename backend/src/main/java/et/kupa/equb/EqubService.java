package et.kupa.equb;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import et.kupa.auth.AuthService;
import et.kupa.auth.User;
import et.kupa.auth.UserRepository;
import et.kupa.common.ApiException;
import et.kupa.common.Phones;
import et.kupa.common.Secrets;

@Service
public class EqubService {
    private static final Duration INVITE_TTL = Duration.ofDays(7);

    public record Summary(Long id, String name, long amountSantim, Equb.Period period, int size, Equb.Status status,
            boolean collector, String myStatus) {
    }

    /** phone is filled only for the collector, to check who is asking to join. */
    public record Member(Long userId, String name, String status, Integer receivedRound, String phone) {
    }

    public record RoundView(Long id, int number, LocalDate dueDate, Round.Status status) {
    }

    public record Detail(Summary equb, List<Member> members, RoundView currentRound) {
    }

    private final EqubRepository equbs;
    private final MembershipRepository memberships;
    private final InviteRepository invites;
    private final RoundRepository rounds;
    private final UserRepository users;
    private final EqubAccess access;
    private final AuthService auth;

    EqubService(EqubRepository equbs, MembershipRepository memberships, InviteRepository invites,
            RoundRepository rounds, UserRepository users, EqubAccess access, AuthService auth) {
        this.equbs = equbs;
        this.memberships = memberships;
        this.invites = invites;
        this.rounds = rounds;
        this.users = users;
        this.access = access;
        this.auth = auth;
    }

    @Transactional
    public Summary create(Long userId, String name, long amountSantim, Equb.Period period, int size) {
        Equb equb = new Equb();
        equb.name = name.trim();
        equb.amountSantim = amountSantim;
        equb.period = period;
        equb.size = size;
        equb.status = Equb.Status.FORMING;
        equb.collectorId = userId;
        equbs.save(equb);
        Membership membership = join(equb.id, userId);
        membership.status = Membership.Status.APPROVED;
        return summary(equb, membership);
    }

    @Transactional(readOnly = true)
    public List<Summary> mine(Long userId) {
        return memberships.findByUserIdOrderById(userId).stream()
                .map(m -> summary(equbs.findById(m.equbId).orElseThrow(), m))
                .toList();
    }

    @Transactional(readOnly = true)
    public Detail detail(Long equbId, Long userId) {
        Equb equb = access.asMember(equbId, userId);
        boolean collector = equb.collectorId.equals(userId);
        List<Membership> all = memberships.findByEqubIdOrderById(equbId);
        Map<Long, User> names = users.findAllById(all.stream().map(m -> m.userId).toList()).stream()
                .collect(Collectors.toMap(u -> u.id, Function.identity()));
        List<Member> members = all.stream()
                .filter(m -> collector || m.status == Membership.Status.APPROVED)
                .map(m -> new Member(m.userId, names.get(m.userId).name, m.status.name(), m.receivedRound,
                        collector ? names.get(m.userId).phone : null))
                .toList();
        RoundView current = rounds.findFirstByEqubIdOrderByNumberDesc(equbId)
                .map(r -> new RoundView(r.id, r.number, r.dueDate, r.status))
                .orElse(null);
        Membership own = all.stream().filter(m -> m.userId.equals(userId)).findFirst().orElseThrow();
        return new Detail(summary(equb, own), members, current);
    }

    @Transactional
    public String invite(Long equbId, Long userId) {
        Equb equb = access.lockAsCollector(equbId, userId);
        requireForming(equb);
        String code = Secrets.inviteCode();
        Invite invite = new Invite();
        invite.equbId = equbId;
        invite.codeHash = Secrets.hash(code);
        invite.expiresAt = Instant.now().plus(INVITE_TTL);
        invites.save(invite);
        return code;
    }

    /** A signed-in user asks to join. The collector still has to approve. */
    @Transactional
    public Summary accept(Long userId, String code) {
        Invite invite = usableInvite(code);
        Equb equb = equbs.lockById(invite.equbId).orElseThrow();
        requireForming(equb);
        if (memberships.findByEqubIdAndUserId(equb.id, userId).isPresent()) {
            throw ApiException.conflict("You already asked to join this equb");
        }
        use(invite);
        return summary(equb, join(equb.id, userId));
    }

    /** For people without Telegram: creates a new account from an invite. */
    @Transactional
    public AuthService.Signed register(String code, String rawPhone, String name) {
        Invite invite = usableInvite(code);
        Equb equb = equbs.lockById(invite.equbId).orElseThrow();
        requireForming(equb);
        String phone = Phones.normalize(rawPhone);
        if (users.findByPhone(phone).isPresent()) {
            // An invite code must never open an existing account.
            throw ApiException.conflict("This number already has an account. Sign in instead.");
        }
        User user = new User();
        user.phone = phone;
        user.name = name.trim();
        users.save(user);
        use(invite);
        join(equb.id, user.id);
        return auth.signIn(user);
    }

    @Transactional
    public void approve(Long equbId, Long collectorId, Long memberId) {
        Equb equb = access.lockAsCollector(equbId, collectorId);
        requireForming(equb);
        Membership membership = pending(equbId, memberId);
        long approved = memberships.findByEqubIdOrderById(equbId).stream()
                .filter(m -> m.status == Membership.Status.APPROVED).count();
        if (approved >= equb.size) {
            throw ApiException.conflict("The equb is full");
        }
        membership.status = Membership.Status.APPROVED;
    }

    @Transactional
    public void decline(Long equbId, Long collectorId, Long memberId) {
        access.lockAsCollector(equbId, collectorId);
        memberships.delete(pending(equbId, memberId));
    }

    @Transactional
    public RoundView start(Long equbId, Long userId, LocalDate firstDueDate) {
        Equb equb = access.lockAsCollector(equbId, userId);
        requireForming(equb);
        List<Membership> all = memberships.findByEqubIdOrderById(equbId);
        List<Membership> approved = all.stream().filter(m -> m.status == Membership.Status.APPROVED).toList();
        if (approved.size() != equb.size) {
            throw ApiException.conflict("Needs %d approved members, has %d".formatted(equb.size, approved.size()));
        }
        memberships.deleteAll(all.stream().filter(m -> m.status == Membership.Status.PENDING).toList());
        equb.status = Equb.Status.ACTIVE;
        Round round = openRound(equbId, 1, firstDueDate);
        return new RoundView(round.id, round.number, round.dueDate, round.status);
    }

    public Round openRound(Long equbId, int number, LocalDate dueDate) {
        Round round = new Round();
        round.equbId = equbId;
        round.number = number;
        round.dueDate = dueDate;
        round.status = Round.Status.OPEN;
        return rounds.save(round);
    }

    private Membership join(Long equbId, Long userId) {
        Membership membership = new Membership();
        membership.equbId = equbId;
        membership.userId = userId;
        membership.status = Membership.Status.PENDING;
        return memberships.save(membership);
    }

    private Membership pending(Long equbId, Long memberId) {
        return memberships.findByEqubIdAndUserId(equbId, memberId)
                .filter(m -> m.status == Membership.Status.PENDING)
                .orElseThrow(() -> ApiException.notFound("Join request"));
    }

    private Invite usableInvite(String code) {
        return invites.findByCodeHash(Secrets.hash(code.trim().toUpperCase()))
                .filter(i -> i.usedAt == null && i.expiresAt.isAfter(Instant.now()))
                .orElseThrow(() -> ApiException.notFound("Invite"));
    }

    /** Guarded in the database so two requests cannot both use one code. */
    private void use(Invite invite) {
        if (invites.markUsed(invite.id, Instant.now()) != 1) {
            throw ApiException.notFound("Invite");
        }
    }

    private static void requireForming(Equb equb) {
        if (equb.status != Equb.Status.FORMING) {
            throw ApiException.conflict("This equb has already started");
        }
    }

    private static Summary summary(Equb e, Membership mine) {
        return new Summary(e.id, e.name, e.amountSantim, e.period, e.size, e.status,
                e.collectorId.equals(mine.userId), mine.status.name());
    }
}
