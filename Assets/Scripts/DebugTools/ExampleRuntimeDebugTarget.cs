using UnityEngine;

namespace SafeDebugTools
{
    /// <summary>
    /// Example adapter for connecting RuntimeDebugMenu to your own game systems.
    /// Replace the Debug.Log calls with calls into your player, combat, inventory, and AI services.
    /// </summary>
    public sealed class ExampleRuntimeDebugTarget : MonoBehaviour, IRuntimeDebugTarget
    {
        [SerializeField] private bool invulnerable;
        [SerializeField] private bool unlimitedEnergy;
        [SerializeField] private bool noCooldowns;
        [SerializeField] private bool aiPaused;
        [SerializeField] private float damageMultiplier = 1f;
        [SerializeField] private int debugCurrency;

        public bool Invulnerable => invulnerable;
        public bool UnlimitedEnergy => unlimitedEnergy;
        public bool NoCooldowns => noCooldowns;
        public bool AiPaused => aiPaused;
        public float DamageMultiplier => damageMultiplier;
        public int DebugCurrency => debugCurrency;

        public void SetInvulnerable(bool enabled)
        {
            invulnerable = enabled;
            Debug.Log("Debug invulnerable: " + enabled);
        }

        public void SetDamageMultiplier(float multiplier)
        {
            damageMultiplier = Mathf.Max(0.1f, multiplier);
            Debug.Log("Debug damage multiplier: " + damageMultiplier.ToString("0.0") + "x");
        }

        public void SetUnlimitedEnergy(bool enabled)
        {
            unlimitedEnergy = enabled;
            Debug.Log("Debug unlimited energy: " + enabled);
        }

        public void SetNoCooldowns(bool enabled)
        {
            noCooldowns = enabled;
            Debug.Log("Debug no cooldowns: " + enabled);
        }

        public void SetAiPaused(bool enabled)
        {
            aiPaused = enabled;
            Debug.Log("Debug AI paused: " + enabled);
        }

        public void AddDebugCurrency(int amount)
        {
            debugCurrency += Mathf.Max(0, amount);
            Debug.Log("Debug currency: " + debugCurrency);
        }

        public void ResetDebugState()
        {
            invulnerable = false;
            unlimitedEnergy = false;
            noCooldowns = false;
            aiPaused = false;
            damageMultiplier = 1f;
            debugCurrency = 0;
            Debug.Log("Debug state reset.");
        }
    }
}
