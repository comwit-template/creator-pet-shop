/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import Subscribe from "@/services/app/page/subscribe";
import { sampleStore, sampleSubscriptions } from "../fixtures";

const search = new URLSearchParams();
const meta = {
  title: "쇼핑몰/정기배송",
  parameters: {
    nextjs: { navigation: { pathname: "/subscribe" } },
    apiMock: { data: { ...sampleStore, subscriptions: [] } },
  },
  render: () => (
    <TopLevelLayout>
      <Subscribe params={search} />
    </TopLevelLayout>
  ),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const New: Story = {
  name: "새로 시작하기",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // 권하지 않은 주기를 누르면 그 주기로 바뀐다.
    const group = within(
      await canvas.findByRole("group", { name: "받는 주기" }),
    );
    const other = group
      .getAllByRole<HTMLButtonElement>("button", { pressed: false })
      .find((button) => !button.disabled);
    if (!other) return;
    await userEvent.click(other);
    await expect(other).toHaveAttribute("aria-pressed", "true");
  },
};
export const Mine: Story = {
  name: "받고 있는 것 · 건너뛰기와 해지",
  parameters: {
    apiMock: {
      data: { ...sampleStore, subscriptions: sampleSubscriptions.slice(0, 1) },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "이번 건너뛰기" }),
    );
    await expect(await canvas.findByText("2월 5일 금요일")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "건너뛰기 되돌리기" }),
    );
    await expect(await canvas.findByText("1월 8일 금요일")).toBeVisible();
  },
};
export const Closed: Story = {
  name: "새로 받지 않음",
  parameters: {
    apiMock: {
      data: {
        ...sampleStore,
        subscriptions: [],
        storefront: {
          ...sampleStore.storefront,
          subscribe: { ...sampleStore.storefront.subscribe, open: false },
        },
      },
    },
  },
};
