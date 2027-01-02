import { styled } from "@linaria/react";
import { UI_STRINGS } from "@/data/config/ui";
import { useSettingsStore } from "@/store/settingsStore";
import { Button } from "../ui/Button";
import { Panel, Title } from "../ui/Panel";
import { Screen } from "../ui/Screen";

const Box = styled(Panel)`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--px) * 5);
  width: min(560px, 100%);
  text-align: center;
  font-size: var(--fs-sm);
  line-height: 1.3;

  p {
    margin: 0;
  }
`;

const Buttons = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: calc(var(--px) * 4);
`;

/** The flashing-lights warning, shown once before the first game. */
export const FlashWarning = () => {
  const dismiss = useSettingsStore((state) => state.dismissFlashWarning);
  const setReduceFlashes = useSettingsStore((state) => state.setReduceFlashes);
  const strings = UI_STRINGS.flash_warning;

  return (
    <Screen focusKey="flash-warning">
      <Box role="alertdialog" aria-label={strings.title}>
        <Title data-size="md" data-tone="danger">
          {strings.title}
        </Title>
        <p>{strings.body}</p>
        <Buttons>
          <Button tone="primary" size="lg" onClick={dismiss}>
            {strings.confirm}
          </Button>
          <Button
            onClick={() => {
              setReduceFlashes(true);
              dismiss();
            }}
          >
            {strings.reduce}
          </Button>
        </Buttons>
      </Box>
    </Screen>
  );
};
