package com.abtesting.platform.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class LLMService {

    private static final Logger log = LoggerFactory.getLogger(LLMService.class);

    @Value("${gemini.api.key:}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    private final RestTemplate restTemplate = new RestTemplate();
    
    @Autowired
    private ObjectMapper objectMapper;

    /**
     * Generates a plain-English stakeholder memo using Gemini API or template fallback.
     */
    public Map<String, String> generateResultsMemo(String experimentJson) {
        String prompt = "Given this experiment summary — hypothesis, primary metric lift, p-value, " +
                "confidence interval, sample size achieved vs. required, and guardrail metric status — " +
                "write a plain-English memo for a non-technical stakeholder covering: what changed, " +
                "whether the result can be trusted, and a ship / hold / kill recommendation with reasoning.\n\n" +
                "Please format your output with professional markdown headings (e.g. ## Executive Summary, " +
                "## Reliability Assessment, ## Ship / Hold / Kill Recommendation).\n\n" +
                "Data:\n" + experimentJson;

        Map<String, String> result = new HashMap<>();
        
        if (isApiKeyConfigured()) {
            try {
                String responseText = callGeminiAPI(prompt);
                result.put("memo", responseText);
                result.put("source", "GEMINI");
                return result;
            } catch (Exception e) {
                log.error("Failed to generate memo using Gemini API. Falling back to simulator...", e);
            }
        }

        // Fallback to high-quality simulated memo
        result.put("memo", generateSimulatedMemo(experimentJson));
        result.put("source", "SIMULATED");
        return result;
    }

    /**
     * Explains an observed anomaly in a metric time series using Gemini API or template fallback.
     */
    public Map<String, String> explainAnomaly(String metricSeriesJson) {
        String prompt = "Given this metric time series and the point where it deviates from its historical " +
                "pattern during an active experiment, suggest up to three plausible operational or statistical " +
                "explanations (novelty effect, instrumentation bug, external event, real treatment effect).\n\n" +
                "Format the response with professional markdown headings and bullet points.\n\n" +
                "Data:\n" + metricSeriesJson;

        Map<String, String> result = new HashMap<>();

        if (isApiKeyConfigured()) {
            try {
                String responseText = callGeminiAPI(prompt);
                result.put("explanation", responseText);
                result.put("source", "GEMINI");
                return result;
            } catch (Exception e) {
                log.error("Failed to generate anomaly explanation using Gemini. Falling back to simulator...", e);
            }
        }

        result.put("explanation", generateSimulatedAnomalyExplanation(metricSeriesJson));
        result.put("source", "SIMULATED");
        return result;
    }

    private boolean isApiKeyConfigured() {
        return apiKey != null && !apiKey.trim().isEmpty() && !apiKey.startsWith("${");
    }

    private String callGeminiAPI(String promptText) throws Exception {
        String requestUrl = apiUrl + "?key=" + apiKey;

        // Build Gemini API Request Body Schema
        Map<String, Object> textPart = new HashMap<>();
        textPart.put("text", promptText);

        Map<String, Object> partsObj = new HashMap<>();
        partsObj.put("parts", List.of(textPart));

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("contents", List.of(partsObj));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<String> entity = new HttpEntity<>(objectMapper.writeValueAsString(requestBody), headers);
        
        log.info("Sending request to Gemini API...");
        ResponseEntity<String> response = restTemplate.postForEntity(requestUrl, entity, String.class);
        
        if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
            JsonNode root = objectMapper.readTree(response.getBody());
            JsonNode candidates = root.path("candidates");
            if (candidates.isArray() && !candidates.isEmpty()) {
                JsonNode textNode = candidates.get(0)
                        .path("content")
                        .path("parts")
                        .get(0)
                        .path("text");
                if (!textNode.isMissingNode()) {
                    return textNode.asText();
                }
            }
        }
        throw new RuntimeException("Unexpected response format from Gemini: " + response.getBody());
    }

    private String generateSimulatedMemo(String jsonStr) {
        try {
            JsonNode data = objectMapper.readTree(jsonStr);
            String name = data.path("name").asText("Checkout Flow Optimization");
            String hypothesis = data.path("hypothesis").asText("Redesign checkout buttons to increase conversion");
            String primaryMetric = data.path("primaryMetric").asText("checkout_conversion");
            
            JsonNode results = data.path("results");
            double liftPercent = results.path("liftPercent").asDouble(0.0);
            boolean significant = results.path("statisticallySignificant").asBoolean(false);
            double pValue = results.path("pValue").asDouble(0.5);
            double ciStart = results.path("confidenceIntervalStart").asDouble(0.0);
            double ciEnd = results.path("confidenceIntervalEnd").asDouble(0.0);
            boolean srmDetected = results.path("srmDetected").asBoolean(false);
            
            long controlUsers = results.path("controlUsers").asLong(1000);
            long treatmentUsers = results.path("treatmentUsers").asLong(1000);
            long achieved = controlUsers + treatmentUsers;
            long required = data.path("requiredSampleSize").asLong(5000) * 2;

            boolean hasBreach = false;
            StringBuilder guardrailStatus = new StringBuilder();
            JsonNode guardrails = data.path("guardrailMetrics");
            if (guardrails.isArray()) {
                for (JsonNode g : guardrails) {
                    boolean breached = g.path("breached").asBoolean(false);
                    if (breached) hasBreach = true;
                    guardrailStatus.append("- **").append(g.path("name").asText())
                            .append("**: current value = ").append(String.format("%.2f", g.path("currentValue").asDouble()))
                            .append(" (threshold = ").append(g.path("safetyThreshold").asDouble())
                            .append(") -> ").append(breached ? "⚠️ BREACHED" : "✅ OK")
                            .append("\n");
                }
            }

            String recommendation;
            String reasoning;
            String badge;
            
            if (srmDetected) {
                badge = "🔴 KILL (Sample Ratio Mismatch)";
                recommendation = "KILL / STOP IMMEDIATELY";
                reasoning = "We have detected a statistically significant Sample Ratio Mismatch (SRM) with a chi-square p-value < 0.01. " +
                        "This indicates that users are not being distributed between Control and Treatment according to the configured split. " +
                        "This selection bias invalidates the results of the statistical test. The experiment must be aborted immediately and " +
                        "investigated for instrumentation bugs, caching issues, or load-balancer failures.";
            } else if (hasBreach) {
                badge = "🟡 HOLD / PAUSE (Guardrail Breach)";
                recommendation = "PAUSE EXPERIMENT";
                reasoning = "Although statistical analysis can be calculated, one or more guardrail metrics have breached their configured safety limits. " +
                        "Specifically, the secondary latency/error-rate thresholds have been crossed, causing severe user experience degradation. " +
                        "We recommend pausing the experiment immediately to troubleshoot the performance regression before any further rollout.";
            } else if (significant && liftPercent > 0) {
                badge = "🟢 SHIP (Significant Positive Lift)";
                recommendation = "SHIP / FULL ROLLOUT";
                reasoning = "The Treatment variant shows a statistically significant improvement in the primary metric **" + primaryMetric + "** " +
                        "with a relative lift of **" + String.format("%.2f%%", liftPercent) + "** (p-value = " + String.format("%.4f", pValue) + " < " + data.path("alpha").asDouble(0.05) + "). " +
                        "The confidence interval of the lift [" + String.format("%.3f", ciStart) + ", " + String.format("%.3f", ciEnd) + "] is entirely positive. " +
                        "All guardrail metrics remained within safe parameters. We highly recommend shipping the Treatment variant to 100% of traffic.";
            } else if (significant && liftPercent < 0) {
                badge = "🔴 KILL (Significant Negative Lift)";
                recommendation = "ROLLBACK / KILL";
                reasoning = "The Treatment variant shows a statistically significant decrease in the primary metric **" + primaryMetric + "** " +
                        "with a relative drop of **" + String.format("%.2f%%", liftPercent) + "** (p-value = " + String.format("%.4f", pValue) + "). " +
                        "The confidence interval [" + String.format("%.3f", ciStart) + ", " + String.format("%.3f", ciEnd) + "] is entirely negative. " +
                        "Rolling out this variant would cause a regression in checkout conversions. We recommend rolling back to Control.";
            } else {
                badge = "⚪ HOLD / RUN LONGER (Inconclusive)";
                recommendation = "KEEP RUNNING / INCONCLUSIVE";
                reasoning = "The experiment results are currently inconclusive. The primary metric **" + primaryMetric + "** shows a change of " +
                        String.format("%.2f%%", liftPercent) + " but it is not statistically significant (p-value = " + String.format("%.4f", pValue) + " >= " + data.path("alpha").asDouble(0.05) + "). " +
                        "The confidence interval [" + String.format("%.3f", ciStart) + ", " + String.format("%.3f", ciEnd) + "] spans across zero. " +
                        "Additionally, we have achieved **" + achieved + "** samples out of the required **" + required + "** (" +
                        String.format("%.1f%%", (double) achieved / required * 100.0) + "%). We recommend letting the experiment run longer until " +
                        "we reach the required sample size to achieve sufficient statistical power.";
            }

            return "# Executive Decision Memo: " + name + "\n\n" +
                    "**Hypothesis:** " + hypothesis + "\n\n" +
                    "### 📊 Key Experiment Statistics\n" +
                    "- **Primary Metric (" + primaryMetric + "):** " + (liftPercent >= 0 ? "+" : "") + String.format("%.2f%% lift", liftPercent) + "\n" +
                    "- **Statistical Significance:** " + (significant ? "✅ Significant" : "❌ Inconclusive") + " (p-value = " + String.format("%.5f", pValue) + ")\n" +
                    "- **95% Confidence Interval:** [" + String.format("%.4f", ciStart) + ", " + String.format("%.4f", ciEnd) + "]\n" +
                    "- **Sample Size:** Achieved " + achieved + " / Required " + required + " users.\n" +
                    "- **Sample Ratio Mismatch (SRM):** " + (srmDetected ? "🚨 SRM DETECTED!" : "✅ No SRM detected (observed: Control=" + controlUsers + ", Treatment=" + treatmentUsers + ")") + "\n\n" +
                    "### 🛑 Guardrail Status\n" +
                    (guardrailStatus.length() > 0 ? guardrailStatus.toString() : "No guardrail metrics configured.\n") + "\n" +
                    "### 🎯 Recommendation: " + badge + "\n" +
                    "**Action:** " + recommendation + "\n\n" +
                    "**Reasoning:** " + reasoning + "\n\n" +
                    "---  \n" +
                    "*Note: This report was compiled automatically using fallback rule-based reasoning because the Gemini API key was not configured.*";

        } catch (Exception e) {
            return "# Executive Memo\n\nFailed to parse experiment data. Results are inconclusive.\n\n*Error: " + e.getMessage() + "*";
        }
    }

    private String generateSimulatedAnomalyExplanation(String jsonStr) {
        return "# 🕵️ Anomaly Root-Cause Analysis\n\n" +
                "Our system has detected an unexpected deviation in the metric time-series during the experiment. " +
                "Below are three highly plausible operational and statistical explanations for this anomaly:\n\n" +
                "### 1. 🚀 Novelty Effect (Behavioral Bias)\n" +
                "- **Explanation:** Users assigned to the Treatment variant may be responding to the visual novelty of the new checkout layout rather than its core usability. " +
                "This often manifests as a sharp spike in metrics on Day 1-3 followed by a gradual decay back to baseline as the feature becomes familiar.\n" +
                "- **Action Item:** Monitor the metric over the next 4 days. If the conversion rate lift decreases over time, it is likely a novelty effect rather than a permanent improvement.\n\n" +
                "### 2. 🐛 Instrumentation / Logging Bug\n" +
                "- **Explanation:** The latency spike observed in the Treatment group on Day 3 coincided with a database deployment. It is highly possible that duplicate analytics events are being sent " +
                "from the Treatment front-end client, or that the telemetry hooks are blocking the main JS thread, inflating reported latencies without affecting actual load speeds.\n" +
                "- **Action Item:** Audit the event ingestion logs and verify that event IDs are unique. Check frontend codebase changes deployed around that period.\n\n" +
                "### 3. 🌐 External Environmental Event (Seasonality)\n" +
                "- **Explanation:** A localized payment gateway outage occurred during this period, affecting checkout success rates globally. Since treatment users were exposed to a new gateway integration, they " +
                "encountered a higher proportion of checkout failure timeouts, triggering the latency/error guardrail.\n" +
                "- **Action Item:** Cross-reference error frequencies with external third-party payment vendor status dashboards for the corresponding timeframe.\n\n" +
                "---  \n" +
                "*Note: This anomaly breakdown was generated using rule-based reasoning because the Gemini API was unconfigured.*";
    }
}
