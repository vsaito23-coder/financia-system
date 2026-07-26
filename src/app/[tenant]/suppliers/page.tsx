import { listSuppliers } from "@/modules/suppliers/repository/supplier.repository";
import { NewSupplierDialog } from "@/modules/suppliers/components/new-supplier-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function SuppliersPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantId } = await params;
  const suppliers = await listSuppliers(tenantId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Fornecedores</h1>
          <p className="text-sm text-muted-foreground">
            Inclui advogados parceiros/correspondentes — usados nos lançamentos de contas a pagar
            e nas regras de repasse.
          </p>
        </div>
        <NewSupplierDialog tenantId={tenantId} />
      </div>

      {suppliers.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhum fornecedor cadastrado ainda.
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Documento</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead>PIX</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {suppliers.map((supplier) => (
                <TableRow key={supplier.id}>
                  <TableCell className="font-medium">{supplier.name}</TableCell>
                  <TableCell className="text-muted-foreground">{supplier.document}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {supplier.email || supplier.phone || "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {supplier.pixKey || "—"}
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
