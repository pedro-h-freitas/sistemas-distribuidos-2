import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { UserForm } from "@/features/users/components/UserForm";
import { customer } from "../../../helpers/fixtures";
it("envia dados de cadastro e normaliza nome", async () => {
  const save = vi.fn();
  const user = userEvent.setup();
  render(<UserForm onSave={save} busy={false} error={null} />);
  await user.type(screen.getByLabelText("Nome"), " Ana ");
  await user.type(screen.getByLabelText("E-mail"), customer.email);
  await user.type(screen.getByLabelText("Senha"), "password123");
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  expect(save).toHaveBeenCalledExactlyOnceWith({
    name: "Ana",
    email: customer.email,
    password: "password123",
  });
});
it("não envia formulário vazio", async () => {
  const save = vi.fn();
  render(<UserForm onSave={save} busy={false} error={null} />);
  await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
  expect(save).not.toHaveBeenCalled();
});
it("preenche edição sem senha e permite cancelar", async () => {
  const cancel = vi.fn();
  render(
    <UserForm
      user={customer}
      onSave={vi.fn()}
      onCancel={cancel}
      busy
      error={new Error("Falha")}
    />,
  );
  expect(screen.getByLabelText("Nome")).toHaveValue(customer.name);
  expect(screen.queryByLabelText("Senha")).toBeNull();
  expect(screen.getByRole("alert")).toHaveTextContent("Falha");
  expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(cancel).toHaveBeenCalledOnce();
});
