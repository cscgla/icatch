// Claude call for AI action tiles on Android. Written in Java against the official
// anthropic-java SDK and kept free of Android imports, so it compiles and can be
// tested on a plain JVM. The prompt and schema mirror desktop/gazectl/ai_tiles.py.
package sg.hackrift.gazecore;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.core.JsonValue;
import com.anthropic.models.beta.AnthropicBeta;
import com.anthropic.models.beta.messages.BetaBase64ImageSource;
import com.anthropic.models.beta.messages.BetaContentBlock;
import com.anthropic.models.beta.messages.BetaContentBlockParam;
import com.anthropic.models.beta.messages.BetaJsonOutputFormat;
import com.anthropic.models.beta.messages.BetaMessage;
import com.anthropic.models.beta.messages.BetaOutputConfig;
import com.anthropic.models.beta.messages.BetaStopReason;
import com.anthropic.models.beta.messages.MessageCreateParams;

import java.util.List;
import java.util.Map;

public final class AiClient {
    public static final String MODEL = "claude-opus-5-5";

    static final String SYSTEM =
        "You help a person who controls their phone ONLY with their eyes (for example ALS, stroke or "
        + "spinal cord injury). Every selection costs them effort, so propose the 4 to 6 actions they most "
        + "likely want next on the current screen, most likely first.\n"
        + "Rules:\n- Use only element ids from the provided list for click/type actions. Never invent ids.\n"
        + "- Prefer actions that finish a whole goal in one step (e.g. type a full reply) over tiny steps.\n"
        + "- 'type' puts `text` into the editable element given by element_id.\n"
        + "- 'speak' says `text` aloud for people in the room.\n"
        + "- Mark risky=true for anything that sends, pays, deletes, calls, books or posts.\n"
        + "- Labels are 2-5 plain words.";

    private final AnthropicClient client;

    /** apiKey: the caregiver pastes it once in the setup screen; stored in app-private prefs. */
    public AiClient(String apiKey) {
        this.client = AnthropicOkHttpClient.builder().apiKey(apiKey).build();
    }

    static Map<String, Object> schema() {
        Map<String, Object> tile = Map.of(
            "type", "object",
            "properties", Map.of(
                "label", Map.of("type", "string"),
                "action", Map.of("type", "string",
                    "enum", List.of("click", "type", "scroll_down", "scroll_up", "back", "speak")),
                "element_id", Map.of("type", "string"),
                "text", Map.of("type", "string"),
                "risky", Map.of("type", "boolean")),
            "required", List.of("label", "action", "element_id", "text", "risky"),
            "additionalProperties", false);
        return Map.of("type", "object",
            "properties", Map.of("tiles", Map.of("type", "array", "items", tile)),
            "required", List.of("tiles"), "additionalProperties", false);
    }

    static MessageCreateParams buildParams(String jpegBase64, String elementLines, String context) {
        BetaJsonOutputFormat.Schema.Builder sb = BetaJsonOutputFormat.Schema.builder();
        schema().forEach((k, v) -> sb.putAdditionalProperty(k, JsonValue.from(v)));
        return MessageCreateParams.builder()
            .model(MODEL)
            .maxTokens(4000L)
            .system(SYSTEM)
            // Low effort: a recognition task with a user waiting; latency matters more than depth.
            .outputConfig(BetaOutputConfig.builder()
                .effort(BetaOutputConfig.Effort.LOW)
                .format(BetaJsonOutputFormat.builder().schema(sb.build()).build())
                .build())
            // Server-side fallback: if a safety classifier declines, retry on another model instead of failing.
            .addBeta(AnthropicBeta.of("server-side-fallback-2026-07-01"))
            .fallbacksDefault()
            .addUserMessageOfContentBlockParams(List.of(
                BetaContentBlockParam.ofImage(BetaBase64ImageSource.builder()
                    .mediaType(BetaBase64ImageSource.MediaType.IMAGE_JPEG)
                    .data(jpegBase64).build()),
                BetaContentBlockParam.ofText(context + "\n\nClickable elements (id | role | label):\n" + elementLines)))
            .build();
    }

    /** Blocking; call from a background thread. Returns the raw JSON text {"tiles":[...]}. */
    public String suggestTiles(String jpegBase64, String elementLines, String context) {
        BetaMessage m = client.beta().messages().create(buildParams(jpegBase64, elementLines, context));
        if (m.stopReason().isPresent() && m.stopReason().get().equals(BetaStopReason.REFUSAL)) {
            throw new IllegalStateException("The AI declined this screen.");
        }
        for (BetaContentBlock b : m.content()) {
            if (b.text().isPresent()) return b.text().get().text();
        }
        throw new IllegalStateException("Empty AI response");
    }
}
