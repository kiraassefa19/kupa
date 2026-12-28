package et.kupa.auth;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import et.kupa.common.ApiException;
import et.kupa.common.Phones;
import et.kupa.common.Secrets;

/**
 * Failed PIN and code attempts must be saved, so methods that count them do not roll back on ApiException.
 */
@Service
public class AuthService {
    static final int MAX_TRIES = 5;
    private static final Duration LOGIN_TTL = Duration.ofMinutes(5);
    private static final Duration SESSION_TTL = Duration.ofDays(30);

    public record Signed(String sessionToken, String deviceToken, Long userId, String name) {
    }

    public record Started(Long loginId, String pollToken, String startCode) {
    }

    private final UserRepository users;
    private final DeviceRepository devices;
    private final SessionRepository sessions;
    private final LoginRequestRepository logins;
    private final PasswordEncoder encoder;

    AuthService(UserRepository users, DeviceRepository devices, SessionRepository sessions,
            LoginRequestRepository logins, PasswordEncoder encoder) {
        this.users = users;
        this.devices = devices;
        this.sessions = sessions;
        this.logins = logins;
        this.encoder = encoder;
    }

    @Transactional
    public Started startTelegramLogin() {
        String pollToken = Secrets.token();
        LoginRequest request = new LoginRequest();
        request.startCode = Secrets.token();
        request.pollHash = Secrets.hash(pollToken);
        request.expiresAt = Instant.now().plus(LOGIN_TTL);
        logins.save(request);
        return new Started(request.id, pollToken, request.startCode);
    }

    /** The bot received /start with a login code. */
    @Transactional
    public boolean attachChat(String startCode, long chatId) {
        Optional<LoginRequest> request = logins.findByStartCode(startCode)
                .filter(r -> r.userId == null && r.expiresAt.isAfter(Instant.now()));
        request.ifPresent(r -> r.chatId = chatId);
        return request.isPresent();
    }

    /**
     * The sender shared their own contact with the bot. Returns the code they must type into the app.
     * The code stops someone who sends another person a login link from getting into that account.
     */
    @Transactional
    public Optional<String> verifyContact(long chatId, long telegramId, String rawPhone, String name) {
        LoginRequest request = logins.findFirstByChatIdAndUserIdIsNullOrderByIdDesc(chatId)
                .filter(r -> r.expiresAt.isAfter(Instant.now()))
                .orElse(null);
        if (request == null) {
            return Optional.empty();
        }
        String code = Secrets.sixDigits();
        request.userId = verifiedUser(telegramId, Phones.normalize(rawPhone), name).id;
        request.confirmHash = Secrets.hash(code);
        return Optional.of(code);
    }

    private User verifiedUser(long telegramId, String phone, String name) {
        User user = users.findByTelegramId(telegramId).or(() -> users.findByPhone(phone)).orElseGet(() -> {
            User created = new User();
            created.name = name;
            return created;
        });
        boolean takingOver = user.id != null && (!user.phoneVerified || !phone.equals(user.phone));
        users.findByPhone(phone).filter(other -> !other.id.equals(user.id)).ifPresent(other -> {
            throw ApiException.conflict("This phone number belongs to another account");
        });
        if (takingOver) {
            // Whoever registered this account without proving the number loses access.
            sessions.deleteByUserId(user.id);
            devices.deleteByUserId(user.id);
        }
        user.phone = phone;
        user.telegramId = telegramId;
        user.phoneVerified = true;
        return users.save(user);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public Signed completeTelegramLogin(Long loginId, String pollToken, String code) {
        LoginRequest request = logins.lockById(loginId)
                .filter(r -> r.pollHash.equals(Secrets.hash(pollToken)))
                .filter(r -> !r.used && r.userId != null && r.expiresAt.isAfter(Instant.now()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Login expired or not verified yet"));
        if (!request.confirmHash.equals(Secrets.hash(code))) {
            request.failedTries++;
            request.used = request.failedTries >= MAX_TRIES;
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Wrong code");
        }
        request.used = true;
        return signIn(users.findById(request.userId).orElseThrow());
    }

    /** Creates a new device and session for the user. */
    @Transactional
    public Signed signIn(User user) {
        String deviceToken = Secrets.token();
        Device device = new Device();
        device.userId = user.id;
        device.tokenHash = Secrets.hash(deviceToken);
        devices.save(device);
        return new Signed(openSession(device), deviceToken, user.id, user.name);
    }

    @Transactional
    public void setPin(Long userId, String deviceToken, String pin) {
        Device device = devices.findByTokenHash(Secrets.hash(deviceToken))
                .filter(d -> d.userId.equals(userId))
                .orElseThrow(() -> ApiException.notFound("Device"));
        device.pinHash = encoder.encode(pin);
        device.failedTries = 0;
    }

    @Transactional(noRollbackFor = ApiException.class)
    public Signed pinLogin(String deviceToken, String pin) {
        ApiException refused = new ApiException(HttpStatus.UNAUTHORIZED, "Wrong PIN, or sign in again with Telegram");
        Device device = devices.findByTokenHash(Secrets.hash(deviceToken))
                .filter(d -> d.pinHash != null)
                .orElseThrow(() -> refused);
        if (!encoder.matches(pin, device.pinHash)) {
            if (++device.failedTries >= MAX_TRIES) {
                devices.delete(device);
            }
            throw refused;
        }
        device.failedTries = 0;
        User user = users.findById(device.userId).orElseThrow();
        return new Signed(openSession(device), deviceToken, user.id, user.name);
    }

    private String openSession(Device device) {
        String token = Secrets.token();
        Session session = new Session();
        session.userId = device.userId;
        session.deviceId = device.id;
        session.tokenHash = Secrets.hash(token);
        session.expiresAt = Instant.now().plus(SESSION_TTL);
        sessions.save(session);
        return token;
    }

    @Transactional(readOnly = true)
    public Optional<Long> authenticate(String sessionToken) {
        return sessions.findByTokenHash(Secrets.hash(sessionToken))
                .filter(s -> s.expiresAt.isAfter(Instant.now()))
                .map(s -> s.userId);
    }

    @Transactional
    public void signOut(String sessionToken) {
        sessions.findByTokenHash(Secrets.hash(sessionToken)).ifPresent(sessions::delete);
    }
}
