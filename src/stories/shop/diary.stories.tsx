/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import Diary from "@/services/app/page/diary";
import { sampleStore } from "../fixtures";

const meta = {
  title: "쇼핑몰/먹여 본 기록",
  parameters: { nextjs: { navigation: { pathname: "/diary" } } },
  render: () => (
    <TopLevelLayout>
      <Diary />
    </TopLevelLayout>
  ),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Sample: Story = {
  name: "견본 상점",
  parameters: { apiMock: { data: sampleStore } },
};
export const Empty: Story = { name: "기록 없음" };
