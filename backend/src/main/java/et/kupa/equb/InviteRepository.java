package et.kupa.equb;

import java.time.Instant;
import java.util.Optional;


import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;

public interface InviteRepository extends JpaRepository<Invite, Long> {
    Optional<Invite> findByCodeHash(String codeHash);

    @Modifying
    @Query("update Invite i set i.usedAt = :now where i.id = :id and i.usedAt is null")
    int markUsed(Long id, Instant now);
}
