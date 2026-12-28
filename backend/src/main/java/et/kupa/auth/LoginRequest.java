package et.kupa.auth;

import java.time.Instant;

import jakarta.persistence.*;

@Entity
@Table(name = "login_requests")
public class LoginRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public String startCode;
    public String pollHash;
    public Long chatId;
    public Long userId;
    public String confirmHash;
    public int failedTries;
    public boolean used;
    public Instant expiresAt;
}
