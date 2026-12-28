package et.kupa.auth;

import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

public interface DeviceRepository extends JpaRepository<Device, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Device> findByTokenHash(String tokenHash);

    void deleteByUserId(Long userId);
}
