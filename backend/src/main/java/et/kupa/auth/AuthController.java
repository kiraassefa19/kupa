package et.kupa.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import et.kupa.common.ApiException;

@RestController
@RequestMapping("/api/v1")
class AuthController {
    record TelegramStart(Long loginId, String pollToken, String botUrl) {
    }

    record TelegramComplete(@NotNull Long loginId, @NotBlank String pollToken, @NotBlank String code) {
    }

    record SetPin(@NotBlank String deviceToken, @NotNull @Pattern(regexp = "\\d{4}") String pin) {
    }

    record PinLogin(@NotBlank String deviceToken, @NotNull @Pattern(regexp = "\\d{4}") String pin) {
    }

    record Me(Long id, String name, String phone, boolean phoneVerified) {
    }

    private final AuthService auth;
    private final UserRepository users;
    private final String botUsername;

    AuthController(AuthService auth, UserRepository users,
            @Value("${kupa.telegram.bot-username}") String botUsername) {
        this.auth = auth;
        this.users = users;
        this.botUsername = botUsername;
    }

    @SecurityRequirements
    @PostMapping("/auth/telegram/start")
    TelegramStart start() {
        if (botUsername.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Telegram login is not configured");
        }
        AuthService.Started started = auth.startTelegramLogin();
        return new TelegramStart(started.loginId(), started.pollToken(),
                "https://t.me/" + botUsername + "?start=" + started.startCode());
    }

    @SecurityRequirements
    @PostMapping("/auth/telegram/complete")
    AuthService.Signed complete(@Valid @RequestBody TelegramComplete body) {
        return auth.completeTelegramLogin(body.loginId(), body.pollToken(), body.code());
    }

    @SecurityRequirements
    @PostMapping("/auth/pin")
    AuthService.Signed pinLogin(@Valid @RequestBody PinLogin body) {
        return auth.pinLogin(body.deviceToken(), body.pin());
    }

    @PutMapping("/me/pin")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void setPin(@AuthenticationPrincipal Long userId, @Valid @RequestBody SetPin body) {
        auth.setPin(userId, body.deviceToken(), body.pin());
    }

    @GetMapping("/me")
    Me me(@AuthenticationPrincipal Long userId) {
        User user = users.findById(userId).orElseThrow(() -> ApiException.notFound("User"));
        return new Me(user.id, user.name, user.phone, user.phoneVerified);
    }

    @DeleteMapping("/me/session")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void signOut(@Parameter(hidden = true) @RequestHeader("Authorization") String header) {
        auth.signOut(header.substring("Bearer ".length()));
    }
}
