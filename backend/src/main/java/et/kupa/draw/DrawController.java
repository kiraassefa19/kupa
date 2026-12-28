package et.kupa.draw;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class DrawController {
    private final DrawService draws;

    DrawController(DrawService draws) {
        this.draws = draws;
    }

    @PostMapping("/rounds/{roundId}/draw")
    DrawService.Result draw(@AuthenticationPrincipal Long userId, @PathVariable Long roundId) {
        return draws.draw(roundId, userId);
    }

    @GetMapping("/equbs/{equbId}/draws")
    List<DrawService.Result> history(@AuthenticationPrincipal Long userId, @PathVariable Long equbId) {
        return draws.history(equbId, userId);
    }
}
