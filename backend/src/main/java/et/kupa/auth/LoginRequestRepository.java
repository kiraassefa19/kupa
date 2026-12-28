package et.kupa.auth;

import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface LoginRequestRepository extends JpaRepository<LoginRequest, Long> {
    Optional<LoginRequest> findByStartCode(String startCode);

    Optional<LoginRequest> findFirstByChatIdAndUserIdIsNullOrderByIdDesc(Long chatId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from LoginRequest r where r.id = :id")
    Optional<LoginRequest> lockById(Long id);
}
