package et.kupa.payment;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByRoundIdOrderById(Long roundId);

    boolean existsByRoundIdAndUserIdAndStatusIn(Long roundId, Long userId, Collection<Payment.Status> statuses);

    long countByRoundIdAndStatus(Long roundId, Payment.Status status);

    @Query("select r.equbId from Payment p join Round r on r.id = p.roundId where p.id = :id")
    java.util.Optional<Long> equbIdOf(Long id);
}
