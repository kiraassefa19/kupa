package et.kupa.draw;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface DrawRepository extends JpaRepository<Draw, Long> {
    @Query("select d from Draw d join Round r on r.id = d.roundId where r.equbId = :equbId order by r.number")
    List<Draw> findByEqubId(Long equbId);
}
