package et.kupa.equb;

import java.time.LocalDate;

import jakarta.persistence.*;

@Entity
@Table(name = "rounds")
public class Round {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public Long equbId;
    public int number;
    public LocalDate dueDate;
    @Enumerated(EnumType.STRING)
    public Status status;

    public enum Status {
        OPEN, DRAWN
    }
}
