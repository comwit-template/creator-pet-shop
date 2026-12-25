/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import SubscriptionsPage from "@/services/admin/page/subscriptions";
import { adminRoutes } from "@/lib/admin-routes";
import { sampleSubscriptions } from "../fixtures";
import { adminPageDecorators, adminPageParameters } from "./preview";

const meta = {
  id: "admin-subscriptions",
  title: "어드민/정기배송",
  component: SubscriptionsPage,
  decorators: adminPageDecorators,
  parameters: { ...adminPageParameters(adminRoutes.subscriptions) },
  tags: ["!autodocs"],
} satisfies Meta<typeof SubscriptionsPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "목록" };
export const Sample: Story = {
  name: "견본 상점",
  parameters: { apiMock: { data: { subscriptions: sampleSubscriptions } } },
};
export const Empty: Story = {
  name: "빈 화면",
  parameters: { apiMock: { mode: "empty" } },
};
export const Loading: Story = {
  name: "로딩",
  parameters: { apiMock: { mode: "loading" } },
};
export const Error: Story = {
  name: "오류",
  parameters: { apiMock: { mode: "error" } },
};
