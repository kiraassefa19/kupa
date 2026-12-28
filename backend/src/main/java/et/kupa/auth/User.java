package et.kupa.auth;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public String phone;
    public String name;
    public Long telegramId;
    public boolean phoneVerified;
}
