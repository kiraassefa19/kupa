package et.kupa.payment;

import jakarta.persistence.*;

@Entity
@Table(name = "payments")
public class Payment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public Long roundId;
    public Long userId;
    public long amountSantim;
    @Enumerated(EnumType.STRING)
    public Method method;
    public String reference;
    @Enumerated(EnumType.STRING)
    public Status status;

    public enum Method {
        TELEBIRR, CBE_BIRR, CASH
    }

    public enum Status {
        SUBMITTED, CONFIRMED, REJECTED, REVERSED
    }
}
