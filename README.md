# Safe Unity Runtime Debug Menu

This repository contains a small, first-party Unity debug menu that you can add
to your own game during development and QA. It is not designed to modify,
inject into, or bypass protections in third-party games or services.

## What is included

- `Assets/Scripts/DebugTools/RuntimeDebugMenu.cs`
  - A draggable `OnGUI` debug menu.
  - Toggle key support for desktop testing.
  - Three-finger tap support for mobile testing.
  - Development-build gating so it is disabled in normal release builds.
- `Assets/Scripts/DebugTools/ExampleRuntimeDebugTarget.cs`
  - A sample adapter that shows how to connect menu options to your own game
    systems.

## Menu options

The sample menu exposes common QA controls for your own project:

- Invulnerable
- Damage multiplier
- Unlimited energy
- No cooldowns
- Pause AI
- Grant debug currency
- Reset debug state

These controls call the `IRuntimeDebugTarget` interface. You decide how each
setting maps to your own health, combat, energy, cooldown, AI, and inventory
systems.

## Unity setup

1. Copy the `Assets/Scripts/DebugTools` folder into your Unity project.
2. Create an empty GameObject in your scene, for example `RuntimeDebugMenu`.
3. Add the `RuntimeDebugMenu` component to that GameObject.
4. Add `ExampleRuntimeDebugTarget` to any GameObject to test the menu, or
   implement `IRuntimeDebugTarget` in one of your own systems.
5. Optionally drag your `IRuntimeDebugTarget` MonoBehaviour into the menu's
   `Target Behaviour` field. If left empty, the menu searches the active scene.

## Opening the menu

- Unity Editor / desktop: press the BackQuote key.
- Android / iOS: tap the screen with three fingers at the same time.

Both inputs can be configured in the `RuntimeDebugMenu` inspector.

## Build safety

The menu is compiled as active only when one of these conditions is true:

- Running in the Unity Editor.
- Running a Development Build.
- `ENABLE_RUNTIME_DEBUG_MENU` is present in Scripting Define Symbols.

For production builds, remove `ENABLE_RUNTIME_DEBUG_MENU` and build with
Development Build disabled.

## Connecting to real game systems

Replace the `Debug.Log` calls in `ExampleRuntimeDebugTarget` with calls to your
own code. For example:

```csharp
public void SetInvulnerable(bool enabled)
{
    playerHealth.SetDebugInvulnerable(enabled);
}

public void SetDamageMultiplier(float multiplier)
{
    combatRules.SetDebugDamageMultiplier(multiplier);
}
```

Keep debug state server-authoritative where appropriate. If your game has
online features, only enable these options in local development environments or
private QA builds.
