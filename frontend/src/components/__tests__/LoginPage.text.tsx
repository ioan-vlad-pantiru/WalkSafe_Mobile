import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import LoginPage from "../../app/pages/LoginPage";
import { UserProvider } from "../../context/UserProvider";
import { restoreSession, signIn } from "../../utils/session";

jest.mock("../../utils/session", () => ({ restoreSession: jest.fn(), signIn: jest.fn() }));
jest.mock("../AuthLayout", () => ({ __esModule: true, default: ({ children }: any) => children }));

const navigation: any = { reset: jest.fn(), navigate: jest.fn() };
const show = () =>
  render(
    <UserProvider>
      <LoginPage navigation={navigation} route={{ key: "Login", name: "Login" }} />
    </UserProvider>
  );
const home = { index: 0, routes: [{ name: "Home" }] };

describe("LoginPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (restoreSession as jest.Mock).mockResolvedValue(null);
  });

  test("goes straight to the map when the session is still valid", async () => {
    (restoreSession as jest.Mock).mockResolvedValue({ username: "ana" });
    show();
    await waitFor(() => expect(navigation.reset).toHaveBeenCalledWith(home));
  });

  test("names the fields that are empty and doesn't call the server", async () => {
    const screen = show();
    fireEvent.press(await screen.findByRole("button", { name: "Log in" }));
    expect(screen.getByText("Enter your username.")).toBeTruthy();
    expect(screen.getByText("Enter your password.")).toBeTruthy();
    expect(signIn).not.toHaveBeenCalled();
  });

  test("logs in and opens the map", async () => {
    (signIn as jest.Mock).mockResolvedValue({ username: "ana" });
    const screen = show();
    fireEvent.changeText(await screen.findByLabelText("Username"), " ana ");
    fireEvent.changeText(screen.getByLabelText("Password"), "correct horse");
    fireEvent.press(screen.getByRole("button", { name: "Log in" }));
    await waitFor(() => expect(navigation.reset).toHaveBeenCalledWith(home));
    expect(signIn).toHaveBeenCalledWith("ana", "correct horse");
  });

  test("shows why the login failed and stays on the screen", async () => {
    (signIn as jest.Mock).mockRejectedValue(new Error("Can't reach WalkSafe."));
    const screen = show();
    fireEvent.changeText(await screen.findByLabelText("Username"), "ana");
    fireEvent.changeText(screen.getByLabelText("Password"), "whatever");
    fireEvent.press(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("Can't reach WalkSafe.")).toBeTruthy();
    expect(navigation.reset).not.toHaveBeenCalled();
  });
});
