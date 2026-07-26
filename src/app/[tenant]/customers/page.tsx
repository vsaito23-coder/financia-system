import { listCustomers } from "@/modules/customers/repository/customer.repository";
import { NewCustomerDialog } from "@/modules/customers/components/new-customer-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function CustomersPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantId } = await params;
  const customers = await listCustomers(tenantId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Clientes do escritório</h1>
          <p className="text-sm text-muted-foreground">
            Quem paga honorários ao escritório — usados nos lançamentos de contas a receber.
          </p>
        </div>
        <NewCustomerDialog tenantId={tenantId} />
      </div>

      {customers.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhum cliente cadastrado ainda.
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Documento</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Contato</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium">{customer.name}</TableCell>
                  <TableCell className="text-muted-foreground">{customer.document}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {customer.personType === "PF" ? "Pessoa física" : "Pessoa jurídica"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {customer.email || customer.phone || "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
