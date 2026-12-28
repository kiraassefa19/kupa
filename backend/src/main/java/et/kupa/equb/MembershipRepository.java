package et.kupa.equb;

import java.util.List;
import java.util.Optional;


import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

public interface MembershipRepository extends JpaRepository<Membership, Long> {
    Optional<Membership> findByEqubIdAndUserId(Long equbId, Long userId);

    List<Membership> findByEqubIdOrderById(Long equbId);

    List<Membership> findByUserIdOrderById(Long userId);
}
