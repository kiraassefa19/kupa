package et.kupa.equb;

import java.time.Instant;

import jakarta.persistence.*;

@Entity
@Table(name = "invites")
public class Invite {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public Long equbId;
    public String codeHash;
    public Instant expiresAt;
    public Instant usedAt;
}
