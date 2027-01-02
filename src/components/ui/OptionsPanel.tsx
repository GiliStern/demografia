import { styled } from "@linaria/react";
import { UI_STRINGS } from "@/data/config/ui";
import { useSettingsStore } from "@/store/settingsStore";
import { Button } from "./Button";

const Rows = styled.div`
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: calc(var(--px) * 2) calc(var(--px) * 5);
  width: min(420px, 100%);
  font-size: var(--fs-sm);
`;

interface ToggleProps {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

const Toggle = ({ label, value, onChange }: ToggleProps) => (
  <>
    <span>{label}</span>
    <Button
      size="sm"
      tone={value ? "primary" : "secondary"}
      role="switch"
      aria-checked={value}
      aria-label={label}
      onClick={() => onChange(!value)}
    >
      {value ? UI_STRINGS.options.on : UI_STRINGS.options.off}
    </Button>
  </>
);

/** The settings, shared by the options screen and the pause menu. */
export const OptionsPanel = () => {
  const settings = useSettingsStore();
  const strings = UI_STRINGS.options;

  return (
    <Rows>
      <Toggle
        label={UI_STRINGS.common.music}
        value={!settings.musicMuted}
        onChange={(on) => settings.setMusicMuted(!on)}
      />
      <Toggle
        label={UI_STRINGS.common.sfx}
        value={!settings.sfxMuted}
        onChange={(on) => settings.setSfxMuted(!on)}
      />
      <Toggle
        label={strings.damage_numbers}
        value={settings.damageNumbers}
        onChange={settings.setDamageNumbers}
      />
      <Toggle
        label={strings.screen_shake}
        value={settings.screenShake}
        onChange={settings.setScreenShake}
      />
      <Toggle
        label={strings.reduce_flashes}
        value={settings.reduceFlashes}
        onChange={settings.setReduceFlashes}
      />
    </Rows>
  );
};
