package et.kupa.equb;

import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface EqubRepository extends JpaRepository<Equb, Long> {
    /** Every change to a group takes this lock first, so changes to one group never overlap. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Equb e where e.id = :id")
    Optional<Equb> lockById(Long id);
}
