package et.kupa.equb;


import jakarta.persistence.*;

@Entity
@Table(name = "memberships")
public class Membership {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public Long equbId;
    public Long userId;
    @Enumerated(EnumType.STRING)
    public Status status;
    public Integer receivedRound;

    public enum Status {
        PENDING, APPROVED
    }
}
