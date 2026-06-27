using System;
using UnityEngine;

namespace SafeDebugTools
{
    /// <summary>
    /// Contract implemented by your own game systems to receive debug-menu changes.
    /// Keep implementation code inside your project; this menu does not modify third-party apps.
    /// </summary>
    public interface IRuntimeDebugTarget
    {
        void SetInvulnerable(bool enabled);
        void SetDamageMultiplier(float multiplier);
        void SetUnlimitedEnergy(bool enabled);
        void SetNoCooldowns(bool enabled);
        void SetAiPaused(bool enabled);
        void AddDebugCurrency(int amount);
        void ResetDebugState();
    }

    /// <summary>
    /// Small runtime debug menu for first-party Unity projects.
    /// Enabled in the Unity Editor and Development Builds by default.
    /// Add ENABLE_RUNTIME_DEBUG_MENU to Scripting Define Symbols to include it in other builds.
    /// </summary>
    public sealed class RuntimeDebugMenu : MonoBehaviour
    {
        private const float WindowWidth = 360f;
        private const float WindowHeight = 470f;
        private const int WindowId = 72011;

        [Header("Target")]
        [Tooltip("Optional MonoBehaviour implementing IRuntimeDebugTarget. If empty, the menu searches the active scene.")]
        [SerializeField] private MonoBehaviour targetBehaviour;

        [Header("Input")]
        [SerializeField] private KeyCode toggleKey = KeyCode.BackQuote;
        [SerializeField] private bool enableThreeFingerTap = true;

        [Header("Defaults")]
        [SerializeField] private bool visibleOnStart;
        [SerializeField] private int currencyGrantAmount = 100;
        [SerializeField] private float minDamageMultiplier = 1f;
        [SerializeField] private float maxDamageMultiplier = 10f;

        private IRuntimeDebugTarget target;
        private Rect windowRect = new Rect(24f, 24f, WindowWidth, WindowHeight);
        private Vector2 scrollPosition;

        private bool menuVisible;
        private bool invulnerable;
        private bool unlimitedEnergy;
        private bool noCooldowns;
        private bool aiPaused;
        private float damageMultiplier = 1f;

        private bool IsAvailable
        {
            get
            {
#if UNITY_EDITOR || DEVELOPMENT_BUILD || ENABLE_RUNTIME_DEBUG_MENU
                return true;
#else
                return false;
#endif
            }
        }

        private void Awake()
        {
            if (!IsAvailable)
            {
                enabled = false;
                return;
            }

            menuVisible = visibleOnStart;
            minDamageMultiplier = Mathf.Max(0.1f, minDamageMultiplier);
            maxDamageMultiplier = Mathf.Max(minDamageMultiplier, maxDamageMultiplier);
            damageMultiplier = Mathf.Clamp(damageMultiplier, minDamageMultiplier, maxDamageMultiplier);
            ResolveTarget();
        }

        private void Update()
        {
            if (!IsAvailable)
            {
                return;
            }

            if (Input.GetKeyDown(toggleKey) || WasThreeFingerTap())
            {
                menuVisible = !menuVisible;
            }
        }

        private void OnGUI()
        {
            if (!IsAvailable || !menuVisible)
            {
                return;
            }

            windowRect = GUI.Window(WindowId, windowRect, DrawWindow, "Runtime Debug Menu");
        }

        private void DrawWindow(int id)
        {
            using (new GUILayout.VerticalScope())
            {
                DrawTargetStatus();
                GUILayout.Space(8f);

                scrollPosition = GUILayout.BeginScrollView(scrollPosition, GUILayout.Height(WindowHeight - 72f));
                DrawToggle("Invulnerable", invulnerable, SetInvulnerable);
                DrawDamageMultiplier();
                DrawToggle("Unlimited energy", unlimitedEnergy, SetUnlimitedEnergy);
                DrawToggle("No cooldowns", noCooldowns, SetNoCooldowns);
                DrawToggle("Pause AI", aiPaused, SetAiPaused);
                GUILayout.Space(10f);
                DrawActionButtons();
                GUILayout.EndScrollView();
            }

            GUI.DragWindow(new Rect(0f, 0f, WindowWidth, 24f));
        }

        private void DrawTargetStatus()
        {
            string targetName = target == null ? "No target found" : target.GetType().Name;
            GUILayout.Label("Target: " + targetName);

            if (target == null && GUILayout.Button("Find target in scene"))
            {
                ResolveTarget();
            }
        }

        private void DrawToggle(string label, bool currentValue, Action<bool> setter)
        {
            bool nextValue = GUILayout.Toggle(currentValue, label);
            if (nextValue != currentValue)
            {
                setter(nextValue);
            }
        }

        private void DrawDamageMultiplier()
        {
            GUILayout.Label("Damage multiplier: " + damageMultiplier.ToString("0.0") + "x");
            float nextValue = GUILayout.HorizontalSlider(damageMultiplier, minDamageMultiplier, maxDamageMultiplier);
            nextValue = Mathf.Round(nextValue * 10f) / 10f;

            if (!Mathf.Approximately(nextValue, damageMultiplier))
            {
                damageMultiplier = nextValue;
                target?.SetDamageMultiplier(damageMultiplier);
            }
        }

        private void DrawActionButtons()
        {
            if (GUILayout.Button("Grant debug currency +" + currencyGrantAmount))
            {
                target?.AddDebugCurrency(currencyGrantAmount);
            }

            if (GUILayout.Button("Reset debug state"))
            {
                invulnerable = false;
                unlimitedEnergy = false;
                noCooldowns = false;
                aiPaused = false;
                damageMultiplier = 1f;
                target?.ResetDebugState();
            }

            if (GUILayout.Button("Close"))
            {
                menuVisible = false;
            }
        }

        private void SetInvulnerable(bool enabled)
        {
            invulnerable = enabled;
            target?.SetInvulnerable(enabled);
        }

        private void SetUnlimitedEnergy(bool enabled)
        {
            unlimitedEnergy = enabled;
            target?.SetUnlimitedEnergy(enabled);
        }

        private void SetNoCooldowns(bool enabled)
        {
            noCooldowns = enabled;
            target?.SetNoCooldowns(enabled);
        }

        private void SetAiPaused(bool enabled)
        {
            aiPaused = enabled;
            target?.SetAiPaused(enabled);
        }

        private bool WasThreeFingerTap()
        {
            if (!enableThreeFingerTap || Input.touchCount != 3)
            {
                return false;
            }

            for (int i = 0; i < Input.touchCount; i++)
            {
                if (Input.GetTouch(i).phase != TouchPhase.Began)
                {
                    return false;
                }
            }

            return true;
        }

        private void ResolveTarget()
        {
            target = targetBehaviour as IRuntimeDebugTarget;
            if (target != null)
            {
                return;
            }

            MonoBehaviour[] behaviours = FindObjectsOfType<MonoBehaviour>();
            foreach (MonoBehaviour behaviour in behaviours)
            {
                target = behaviour as IRuntimeDebugTarget;
                if (target != null)
                {
                    targetBehaviour = behaviour;
                    return;
                }
            }

            Debug.LogWarning("RuntimeDebugMenu could not find an IRuntimeDebugTarget in the active scene.");
        }
    }
}
