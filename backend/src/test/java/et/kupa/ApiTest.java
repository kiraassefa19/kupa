package et.kupa;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import et.kupa.telegram.TelegramSender;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(properties = { "kupa.telegram.bot-username=kupa_test_bot", "kupa.telegram.webhook-secret=hook" })
@AutoConfigureMockMvc
@Import(ApiTest.Fakes.class)
class ApiTest {
    static final List<String> SENT = new ArrayList<>();

    @TestConfiguration
    static class Fakes {
        @Bean
        @Primary
        TelegramSender recordingSender() {
            return (chatId, text, ask) -> SENT.add(text);
        }
    }

    record Reply(int status, JsonNode body) {
    }

    record Person(String token, String device, long id) {
    }

    @Autowired
    MockMvc mvc;
    @Autowired
    JdbcTemplate jdbc;
    final JsonMapper json = JsonMapper.builder().build();

    Reply call(String method, String path, Person as, Object body) throws Exception {
        MockHttpServletRequestBuilder builder = request(HttpMethod.valueOf(method), "/api/v1" + path);
        if (as != null) {
            builder.header("Authorization", "Bearer " + as.token());
        }
        if (body != null) {
            builder.contentType("application/json").content(json.writeValueAsString(body));
        }
        var response = mvc.perform(builder).andReturn().getResponse();
        String text = response.getContentAsString();
        return new Reply(response.getStatus(), text.isBlank() ? null : json.readTree(text));
    }

    JsonNode ok(String method, String path, Person as, Object body) throws Exception {
        Reply reply = call(method, path, as, body);
        assertThat(reply.status()).as(method + " " + path + " " + reply.body()).isBetween(200, 299);
        return reply.body();
    }

    int status(String method, String path, Person as, Object body) throws Exception {
        return call(method, path, as, body).status();
    }

    static long randomId() {
        return ThreadLocalRandom.current().nextLong(1_000_000, 9_000_000);
    }

    static String phone() {
        return "2519" + ThreadLocalRandom.current().nextInt(10_000_000, 99_999_999);
    }

    void webhook(String secret, long sender, Object contactOwner, String phone, String text) throws Exception {
        var message = new java.util.HashMap<String, Object>();
        message.put("from", java.util.Map.of("id", sender));
        message.put("chat", java.util.Map.of("id", sender, "type", "private"));
        if (text != null) {
            message.put("text", text);
        } else {
            message.put("contact", java.util.Map.of("phone_number", phone, "user_id", contactOwner, "first_name", "Test"));
        }
        mvc.perform(request(HttpMethod.POST, "/api/v1/telegram/webhook")
                .header("X-Telegram-Bot-Api-Secret-Token", secret)
                .contentType("application/json")
                .content(json.writeValueAsString(java.util.Map.of("message", message)))).andReturn();
    }

    static String lastCode() {
        var matcher = Pattern.compile("\\d{6}").matcher(SENT.getLast());
        assertThat(matcher.find()).as(SENT.getLast()).isTrue();
        return matcher.group();
    }

    Person person(JsonNode signed) {
        return new Person(signed.get("sessionToken").asString(), signed.get("deviceToken").asString(),
                signed.get("userId").asLong());
    }

    JsonNode startLogin(long telegramId) throws Exception {
        JsonNode start = ok("POST", "/auth/telegram/start", null, null);
        String startCode = start.get("botUrl").asString().split("start=")[1];
        webhook("hook", telegramId, null, null, "/start " + startCode);
        return start;
    }

    java.util.Map<String, Object> completion(JsonNode start, String code) {
        return java.util.Map.of("loginId", start.get("loginId").asLong(),
                "pollToken", start.get("pollToken").asString(), "code", code);
    }

    Person signUp() throws Exception {
        long telegramId = randomId();
        JsonNode start = startLogin(telegramId);
        webhook("hook", telegramId, telegramId, phone(), null);
        return person(ok("POST", "/auth/telegram/complete", null, completion(start, lastCode())));
    }

    java.util.Map<String, Object> newEqub(int size) {
        return java.util.Map.of("name", "Office", "amountSantim", 500_000, "period", "MONTHLY", "size", size);
    }

    void join(long equbId, Person collector, Person member) throws Exception {
        String code = ok("POST", "/equbs/" + equbId + "/invites", collector, null).get("code").asString();
        ok("POST", "/invites/accept", member, java.util.Map.of("code", code));
        ok("POST", "/equbs/" + equbId + "/members/" + member.id() + "/approve", collector, null);
    }

    @Test
    void fullCycleWhereEveryMemberReceivesExactlyOnce() throws Exception {
        Person collector = signUp(), second = signUp(), third = signUp();
        long equbId = ok("POST", "/equbs", collector, newEqub(3)).get("id").asLong();
        join(equbId, collector, second);
        var start = java.util.Map.of("firstDueDate", LocalDate.now().plusDays(3).toString());
        assertThat(status("POST", "/equbs/" + equbId + "/start", collector, start)).isEqualTo(409);
        join(equbId, collector, third);
        long roundId = ok("POST", "/equbs/" + equbId + "/start", collector, start).get("id").asLong();

        var winners = new ArrayList<Long>();
        for (int round = 1; round <= 3; round++) {
            String payments = "/rounds/" + roundId + "/payments";
            var cash = java.util.Map.of("method", "CASH");
            ok("POST", payments, collector, cash);
            assertThat(status("POST", payments, second, java.util.Map.of("method", "CASH", "userId", third.id())))
                    .isEqualTo(403);
            long paymentId = ok("POST", payments, second, cash).get("id").asLong();
            assertThat(status("POST", payments, second, cash)).isEqualTo(409);
            ok("POST", payments, collector, java.util.Map.of("method", "TELEBIRR", "userId", third.id()));
            // one submitted payment is not yet confirmed
            assertThat(status("POST", "/rounds/" + roundId + "/draw", collector, null)).isEqualTo(409);
            assertThat(status("POST", "/payments/" + paymentId + "/confirm", second, null)).isEqualTo(403);
            ok("POST", "/payments/" + paymentId + "/confirm", collector, null);
            assertThat(status("POST", "/rounds/" + roundId + "/draw", second, null)).isEqualTo(403);
            winners.add(ok("POST", "/rounds/" + roundId + "/draw", collector, null).get("winnerId").asLong());
            assertThat(status("POST", "/rounds/" + roundId + "/draw", collector, null)).isEqualTo(409);
            assertThat(status("POST", "/payments/" + paymentId + "/reverse", collector,
                    java.util.Map.of("reason", "late"))).isEqualTo(409);
            JsonNode detail = ok("GET", "/equbs/" + equbId, second, null);
            if (round < 3) {
                roundId = detail.get("currentRound").get("id").asLong();
            } else {
                assertThat(detail.get("equb").get("status").asString()).isEqualTo("COMPLETED");
            }
        }
        assertThat(winners).containsExactlyInAnyOrder(collector.id(), second.id(), third.id());
        assertThat(ok("GET", "/equbs/" + equbId + "/draws", third, null).size()).isEqualTo(3);
        assertThatThrownBy(() -> jdbc.update("delete from draws")).hasMessageContaining("append-only");
        assertThatThrownBy(() -> jdbc.update("update payment_events set note = 'x'"))
                .hasMessageContaining("append-only");
    }

    @Test
    void outsidersSeeNothingAndPhonesStayPrivate() throws Exception {
        Person collector = signUp(), member = signUp(), outsider = signUp();
        long equbId = ok("POST", "/equbs", collector, newEqub(2)).get("id").asLong();
        join(equbId, collector, member);
        assertThat(status("GET", "/equbs/" + equbId, outsider, null)).isEqualTo(404);
        assertThat(status("POST", "/equbs/" + equbId + "/invites", outsider, null)).isEqualTo(404);
        assertThat(status("POST", "/equbs/" + equbId + "/invites", member, null)).isEqualTo(403);
        assertThat(status("GET", "/equbs", null, null)).isEqualTo(401);
        JsonNode seen = ok("GET", "/equbs/" + equbId, member, null);
        assertThat(seen.get("members").get(0).get("phone").isNull()).isTrue();
    }

    @Test
    void inviteWorksOnceAndNeverOpensAnExistingAccount() throws Exception {
        Person collector = signUp();
        long equbId = ok("POST", "/equbs", collector, newEqub(3)).get("id").asLong();
        String code = ok("POST", "/equbs/" + equbId + "/invites", collector, null).get("code").asString();
        String existing = ok("GET", "/me", collector, null).get("phone").asString();
        assertThat(status("POST", "/auth/invite", null,
                java.util.Map.of("code", code, "phone", existing, "name", "X"))).isEqualTo(409);
        String number = "0" + phone().substring(3);
        var body = java.util.Map.of("code", code, "phone", number, "name", "Abebe");
        Person added = person(ok("POST", "/auth/invite", null, body));
        assertThat(status("POST", "/auth/invite", null,
                java.util.Map.of("code", code, "phone", phone(), "name", "Y"))).isEqualTo(404);
        // pending members cannot read the group
        assertThat(status("GET", "/equbs/" + equbId, added, null)).isEqualTo(404);

        // the real owner of the number verifies it with Telegram: the unverified sessions end
        long telegramId = randomId();
        JsonNode start = startLogin(telegramId);
        webhook("hook", telegramId, telegramId, "251" + number.substring(1), null);
        Person owner = person(ok("POST", "/auth/telegram/complete", null, completion(start, lastCode())));
        assertThat(owner.id()).isEqualTo(added.id());
        assertThat(status("GET", "/me", added, null)).isEqualTo(401);
    }

    @Test
    void telegramLoginNeedsOwnContactSecretAndCode() throws Exception {
        long telegramId = randomId();
        JsonNode start = startLogin(telegramId);
        webhook("wrong", telegramId, telegramId, phone(), null);
        webhook("hook", telegramId, telegramId + 1, phone(), null);
        assertThat(SENT.getLast()).contains("own number");
        assertThat(status("POST", "/auth/telegram/complete", null, completion(start, "000000"))).isEqualTo(401);

        webhook("hook", telegramId, telegramId, phone(), null);
        String code = lastCode();
        String wrong = code.equals("111111") ? "222222" : "111111";
        for (int i = 0; i < 5; i++) {
            assertThat(status("POST", "/auth/telegram/complete", null, completion(start, wrong))).isEqualTo(401);
        }
        assertThat(status("POST", "/auth/telegram/complete", null, completion(start, code))).isEqualTo(401);
    }

    @Test
    void pinNeedsKnownDeviceAndLocksAfterFiveWrongTries() throws Exception {
        Person user = signUp();
        var right = java.util.Map.of("deviceToken", user.device(), "pin", "4821");
        var wrong = java.util.Map.of("deviceToken", user.device(), "pin", "0000");
        ok("PUT", "/me/pin", user, right);
        ok("POST", "/auth/pin", null, right);
        assertThat(status("POST", "/auth/pin", null, java.util.Map.of("deviceToken", "nope", "pin", "4821")))
                .isEqualTo(401);
        for (int i = 0; i < 5; i++) {
            assertThat(status("POST", "/auth/pin", null, wrong)).isEqualTo(401);
        }
        assertThat(status("POST", "/auth/pin", null, right)).isEqualTo(401);
        ok("GET", "/equbs", signUp(), null);
    }

    @Test
    void healthAndApiDocsArePublic() throws Exception {
        for (String path : List.of("/actuator/health", "/actuator/health/readiness", "/v3/api-docs",
                "/swagger-ui/index.html")) {
            var response = mvc.perform(request(HttpMethod.GET, path)).andReturn().getResponse();
            assertThat(response.getStatus()).as(path).isEqualTo(200);
        }
    }
}
