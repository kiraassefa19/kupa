package et.kupa.draw;

import java.time.Instant;

import jakarta.persistence.*;

@Entity
@Table(name = "draws")
public class Draw {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public Long roundId;
    public String eligibleIds;
    public Long winnerId;
    public Instant at;
}
