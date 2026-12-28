package et.kupa.equb;

import java.util.List;
import java.util.Optional;


import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface RoundRepository extends JpaRepository<Round, Long> {
    Optional<Round> findFirstByEqubIdOrderByNumberDesc(Long equbId);

    List<Round> findByEqubIdOrderByNumber(Long equbId);

    @Query("select r.equbId from Round r where r.id = :id")
    Optional<Long> equbIdOf(Long id);
}
