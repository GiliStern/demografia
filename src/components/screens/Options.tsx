import { ArrowRight } from "lucide-react";
import { UI_STRINGS } from "@/data/config/ui";
import { Button } from "../ui/Button";
import { OptionsPanel } from "../ui/OptionsPanel";
import { Panel } from "../ui/Panel";
import { Screen } from "../ui/Screen";

interface OptionsProps {
  onBack: () => void;
}

export const Options = ({ onBack }: OptionsProps) => (
  <Screen
    title={UI_STRINGS.options.title}
    footer={
      <Button onClick={onBack}>
        <ArrowRight aria-hidden /> {UI_STRINGS.common.back}
      </Button>
    }
  >
    <Panel>
      <OptionsPanel />
    </Panel>
  </Screen>
);
