import { useState, type FormEvent } from "react";
import { styled } from "@linaria/react";
import { UI_STRINGS } from "@/data/config/ui";
import { LEADERBOARD_CONFIG } from "@/data/config/leaderboard";
import { cleanPlayerName, submitScore } from "@/services/leaderboard";
import type { LeaderboardEntry } from "@/services/leaderboard";
import { useSettingsStore } from "@/store/settingsStore";
import { Button } from "./Button";
import { Panel } from "./Panel";

const Form = styled(Panel)`
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: calc(var(--px) * 3);
  font-size: var(--fs-md);
`;

const NameInput = styled.input`
  flex: 1;
  min-width: 140px;
  min-height: 44px;
  padding: 0 calc(var(--px) * 3);
  border: 0;
  border-radius: 0;
  box-sizing: border-box;
  background: var(--c-inset);
  box-shadow: var(--frame-sunken);
  color: var(--c-text);
  font: inherit;
  font-weight: 700;

  &:focus-visible {
    outline: var(--px) solid var(--c-gold);
  }
`;

const Message = styled.div`
  flex-basis: 100%;
  color: var(--c-muted);
  font-size: var(--fs-sm);
  text-align: center;

  &[data-tone="ok"] {
    color: var(--c-gold);
  }
`;

type Status = "idle" | "sending" | "sent" | "error";

interface ScoreSubmitFormProps {
  /** The finished run, without the name. */
  run: Omit<LeaderboardEntry, "playerName">;
  onSent: () => void;
}

/** Name field and a button that sends the finished run to the leaderboard. */
export const ScoreSubmitForm = ({ run, onSent }: ScoreSubmitFormProps) => {
  const savedName = useSettingsStore((state) => state.playerName);
  const setPlayerName = useSettingsStore((state) => state.setPlayerName);
  const [name, setName] = useState(savedName);
  const [status, setStatus] = useState<Status>("idle");

  const cleanName = cleanPlayerName(name);
  const canSend = cleanName.length > 0 && status !== "sending";

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSend) return;
    setStatus("sending");
    setPlayerName(cleanName);
    submitScore({ ...run, playerName: cleanName })
      .then(() => {
        setStatus("sent");
        onSent();
      })
      .catch(() => setStatus("error"));
  };

  if (status === "sent") {
    return (
      <Form as="div">
        <Message data-tone="ok">{UI_STRINGS.leaderboard.sent}</Message>
      </Form>
    );
  }

  return (
    <Form as="form" onSubmit={handleSubmit}>
      <NameInput
        value={name}
        onChange={(event) => setName(event.target.value)}
        // Keep typed letters away from the game's keyboard controls.
        onKeyDown={(event) => event.stopPropagation()}
        maxLength={LEADERBOARD_CONFIG.maxNameLength}
        placeholder={UI_STRINGS.leaderboard.name_placeholder}
        aria-label={UI_STRINGS.leaderboard.name_placeholder}
        autoComplete="nickname"
        enterKeyHint="send"
      />
      <Button type="submit" tone="primary" disabled={!canSend}>
        {status === "sending"
          ? UI_STRINGS.leaderboard.sending
          : UI_STRINGS.leaderboard.send}
      </Button>
      {status === "error" && (
        <Message>{UI_STRINGS.leaderboard.send_error}</Message>
      )}
    </Form>
  );
};
