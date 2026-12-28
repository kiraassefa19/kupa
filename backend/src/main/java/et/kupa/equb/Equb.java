package et.kupa.equb;

import java.time.LocalDate;

import jakarta.persistence.*;

@Entity
@Table(name = "equbs")
public class Equb {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public String name;
    public long amountSantim;
    @Enumerated(EnumType.STRING)
    public Period period;
    public int size;
    @Enumerated(EnumType.STRING)
    public Status status;
    public Long collectorId;

    public enum Period {
        DAILY, WEEKLY, MONTHLY;

        public LocalDate next(LocalDate from) {
            return switch (this) {
                case DAILY -> from.plusDays(1);
                case WEEKLY -> from.plusWeeks(1);
                case MONTHLY -> from.plusMonths(1);
            };
        }
    }

    public enum Status {
        FORMING, ACTIVE, COMPLETED
    }
}
