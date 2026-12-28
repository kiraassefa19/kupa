package et.kupa.payment;

import java.time.Instant;

import jakarta.persistence.*;

@Entity
@Table(name = "payment_events")
public class PaymentEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public Long paymentId;
    public Long actorId;
    @Enumerated(EnumType.STRING)
    public Payment.Status action;
    public String note;
    public Instant at;
}
