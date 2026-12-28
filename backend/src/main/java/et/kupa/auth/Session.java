package et.kupa.auth;

import java.time.Instant;

import jakarta.persistence.*;

@Entity
@Table(name = "sessions")
public class Session {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public Long userId;
    public Long deviceId;
    public String tokenHash;
    public Instant expiresAt;
}
