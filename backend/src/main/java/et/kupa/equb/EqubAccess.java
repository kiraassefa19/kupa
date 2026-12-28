package et.kupa.equb;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import et.kupa.common.ApiException;

/** The one place that decides who may see or change a group. Outsiders get "not found". */
@Component
public class EqubAccess {
    private final EqubRepository equbs;
    private final MembershipRepository memberships;

    EqubAccess(EqubRepository equbs, MembershipRepository memberships) {
        this.equbs = equbs;
        this.memberships = memberships;
    }

    public Equb asMember(Long equbId, Long userId) {
        requireApproved(equbId, userId);
        return equbs.findById(equbId).orElseThrow(() -> ApiException.notFound("Equb"));
    }

    /** Locks the group for the rest of the transaction. */
    public Equb lockAsMember(Long equbId, Long userId) {
        requireApproved(equbId, userId);
        return equbs.lockById(equbId).orElseThrow(() -> ApiException.notFound("Equb"));
    }

    public Equb lockAsCollector(Long equbId, Long userId) {
        Equb equb = lockAsMember(equbId, userId);
        if (!equb.collectorId.equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the collector can do this");
        }
        return equb;
    }

    private void requireApproved(Long equbId, Long userId) {
        memberships.findByEqubIdAndUserId(equbId, userId)
                .filter(m -> m.status == Membership.Status.APPROVED)
                .orElseThrow(() -> ApiException.notFound("Equb"));
    }
}
