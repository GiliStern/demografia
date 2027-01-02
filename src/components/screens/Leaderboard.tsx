import { styled } from "@linaria/react";
import { ArrowRight } from "lucide-react";
import { UI_STRINGS } from "@/data/config/ui";
import { Button } from "../ui/Button";
import { LeaderboardTable } from "../ui/LeaderboardTable";
import { Screen } from "../ui/Screen";

const Layout = styled.div`
  width: min(640px, 100%);
`;

interface LeaderboardProps {
  onBack: () => void;
}

export const Leaderboard = ({ onBack }: LeaderboardProps) => (
  <Screen
    subtitle={UI_STRINGS.leaderboard.subtitle}
    footer={
      <Button onClick={onBack}>
        <ArrowRight aria-hidden /> {UI_STRINGS.common.back}
      </Button>
    }
  >
    <Layout>
      <LeaderboardTable />
    </Layout>
  </Screen>
);
