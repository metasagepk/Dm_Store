import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Plus,
  Eye,
  Check,
  X,
  Edit,
  Trash2,
  Search,
  Package,
  Printer,
  Loader2,
  Users,
  CalendarIcon,
  ChevronsUpDown,
} from "lucide-react";
import { getCustomers } from "@/api/customerApi";
import { toast } from "../ui/use-toast";
import {
  getSaleInvoices,
  createSalesInvoice,
  deleteSalesInvoice,
  approveSaleInvoices,
  unapproveSaleInvoices,
  updateSalesInvoice,
  getCompanyimg,
} from "@/api/salesInvoiceApi";
import { fetchProducts } from "@/core/services/api/fetchProducts";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

// ==================== INTERFACES ====================
interface SalesInvoiceItem {
  item_id: number;
  item_name: string;
  uom?: string;
  quantity: number;
  unit_price?: number;
  discount_percentage: number;
  discount_amount?: number;
  tax: number;
  tax_amount?: number;
  row_total?: number;
  exclusive_amount?: number;
  total_amount?: number;
}

interface SalesInvoice {
  sales_invoice_id: number;
  sales_invoice_no: number;
  customer_id: number;
  customer_name: string;
  company_id: number;
  company_name?: string;
  branch_id: number;
  branch_name: string;
  invoice_date: Date;
  total_amount: number;
  status: string;
  remarks: string;
  created_by: string;
  updated_by: string | null;
  updated_date: Date;
  items: SalesInvoiceItem[];
}

interface CompanyData {
  company_id: number;
  company_name: string;
  registration_number: string;
  address: string;
  phone: string;
  email: string;
  image: string;
  module_id: number;
}

interface InvoiceFormItem {
  item_id: number;
  item_name: string;
  uom: string;
  quantity: number;
  unit_price: number;
  discount_percentage: number;
  discount_amount: number;
  tax: number;
  tax_amount: number;
  row_total: number;
}

// ==================== SALES INVOICE FORM COMPONENT ====================
// Replace the SalesInvoiceForm component with this version that uses a full page form

const SalesInvoiceForm: React.FC<SalesInvoiceFormProps> = ({
  editingInvoice,
  onSave,
  onCancel,
}) => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isEditingDataLoaded, setIsEditingDataLoaded] = useState(false);

  const [customer_id, setCustomerId] = useState<number>(0);
  const [customer_name, setCustomerName] = useState<string>("");
  const [invoice_date, setInvoiceDate] = useState<Date>(new Date());
  const [remarks, setRemarks] = useState<string>("");
  const [total_amount, setTotalAmount] = useState<number>(0);

  const [customerOpen, setCustomerOpen] = useState(false);
  const [itemDropdown, setItemDropdown] = useState<number | null>(null);

  const [invoiceItems, setInvoiceItems] = useState<InvoiceFormItem[]>([
    {
      item_id: 0,
      item_name: "",
      uom: "",
      quantity: 0,
      unit_price: 0,
      discount_percentage: 0,
      discount_amount: 0,
      tax: 0,
      tax_amount: 0,
      row_total: 0,
    },
  ]);

  // Load form data
  useEffect(() => {
    const loadData = async () => {
      try {
        const [customersData, productsData] = await Promise.all([
          getCustomers(),
          fetchProducts(),
        ]);

        setCustomers(Array.isArray(customersData) ? customersData : customersData?.data ?? []);
        
        const transformedProducts = (productsData || []).map((product: any) => ({
          product_id: product.product_id || product.id,
          item_id: product.product_id || product.id,
          item_name: product.product_name || product.name,
          uom_name: product.uom_name,
          uom_id: product.uom_id,
          price: product.price,
          rate: product.rate,
          unit_price: product.unit_price,
        }));
        
        setProducts(transformedProducts);
        setIsDataLoaded(true);
      } catch (error) {
        console.error("Failed to load form data", error);
        toast({
          title: "Error",
          description: "Failed to load data",
          variant: "destructive",
        });
        setIsDataLoaded(true);
      }
    };

    loadData();
  }, []);

  // Reset form function
  const resetForm = () => {
    setCustomerId(0);
    setCustomerName("");
    setInvoiceDate(new Date());
    setRemarks("");
    setTotalAmount(0);
    setInvoiceItems([
      {
        item_id: 0,
        item_name: "",
        uom: "",
        quantity: 0,
        unit_price: 0,
        discount_percentage: 0,
        discount_amount: 0,
        tax: 0,
        tax_amount: 0,
        row_total: 0,
      },
    ]);
    setIsEditingDataLoaded(false);
  };

  // Load editing invoice data
  useEffect(() => {
    if (!editingInvoice) {
      if (isDataLoaded) {
        resetForm();
      }
      return;
    }

    if (!isDataLoaded || products.length === 0) {
      return;
    }

    if (isEditingDataLoaded) {
      return;
    }

    // Set basic invoice info
    setCustomerId(editingInvoice.customer_id || 0);
    setCustomerName(editingInvoice.customer_name || "");
    setInvoiceDate(editingInvoice.invoice_date ? new Date(editingInvoice.invoice_date) : new Date());
    setRemarks(editingInvoice.remarks || "");
    setTotalAmount(Number(editingInvoice.total_amount || 0));

    // Check if items exist
    if (!editingInvoice.items || editingInvoice.items.length === 0) {
      setIsEditingDataLoaded(true);
      return;
    }

    // Map items
    const mappedItems = editingInvoice.items.map((item) => {
      const matchedProduct = products.find(p => Number(p.product_id) === Number(item.item_id));
      
      const quantity = Number(item.quantity) || 0;
      const unitPrice = Number(item.unit_price) || 0;
      const discountPercentage = Number(item.discount_percentage) || 0;
      const tax = Number(item.tax) || 0;
      
      const discountAmount = (quantity * unitPrice * discountPercentage) / 100;
      const afterDiscount = (quantity * unitPrice) - discountAmount;
      const taxAmount = (afterDiscount * tax) / 100;
      const rowTotal = afterDiscount + taxAmount;
      
      return {
        item_id: item.item_id,
        item_name: matchedProduct?.item_name || item.item_name || `Item #${item.item_id}`,
        uom: matchedProduct?.uom_name || item.uom || "",
        quantity: quantity,
        unit_price: unitPrice,
        discount_percentage: discountPercentage,
        discount_amount: discountAmount,
        tax: tax,
        tax_amount: taxAmount,
        row_total: Number(item.total_amount) || rowTotal,
      };
    });
    
    setInvoiceItems(mappedItems);
    setIsEditingDataLoaded(true);
    
  }, [editingInvoice, products, isDataLoaded, isEditingDataLoaded]);

  const recalculateTotals = (items: InvoiceFormItem[]) => {
    let total = 0;
    const updatedItems = items.map((item) => {
      const quantity = Number(item.quantity || 0);
      const unitPrice = Number(item.unit_price || 0);
      const discountPercentage = Number(item.discount_percentage || 0);

      const subtotal = quantity * unitPrice;
      const discountAmount = subtotal * (discountPercentage / 100);
      const afterDiscount = subtotal - discountAmount;
      const taxAmount = afterDiscount * (Number(item.tax || 0) / 100);
      const rowTotal = afterDiscount + taxAmount;

      total += rowTotal;

      return {
        ...item,
        discount_amount: discountAmount,
        tax_amount: taxAmount,
        row_total: rowTotal,
      };
    });

    setInvoiceItems(updatedItems);
    setTotalAmount(total);
  };

  useEffect(() => {
    if (invoiceItems.length > 0 && invoiceItems[0].item_id !== 0) {
      recalculateTotals(invoiceItems);
    }
  }, [invoiceItems]);

  const addItemRow = () => {
    setInvoiceItems([
      ...invoiceItems,
      {
        item_id: 0,
        item_name: "",
        uom: "",
        quantity: 0,
        unit_price: 0,
        discount_percentage: 0,
        discount_amount: 0,
        tax: 0,
        tax_amount: 0,
        row_total: 0,
      },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (invoiceItems.length > 1) {
      const newItems = invoiceItems.filter((_, i) => i !== index);
      setInvoiceItems(newItems);
    }
  };

  const handleSelectItem = (rowIndex: number, productId: number) => {
    const selectedProduct = products.find((p) => Number(p.product_id) === Number(productId));
    if (!selectedProduct) return;

    const newItems = [...invoiceItems];
    newItems[rowIndex] = {
      ...newItems[rowIndex],
      item_id: Number(productId),
      item_name: selectedProduct.item_name || "",
      uom: selectedProduct.uom_name || "",
      unit_price: Number(selectedProduct.price || selectedProduct.rate || selectedProduct.unit_price || 0),
    };
    setInvoiceItems(newItems);
    setItemDropdown(null);
  };

  const handleChangeRow = (index: number, field: keyof InvoiceFormItem, value: any) => {
    const newItems = [...invoiceItems];
    newItems[index] = {
      ...newItems[index],
      [field]: field === "quantity" || field === "unit_price" || field === "discount_percentage" || field === "tax"
        ? value === "" ? 0 : Number(value)
        : value,
    };
    setInvoiceItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (!customer_id || customer_id === 0) {
        toast({
          title: "Customer Required",
          description: "Please select a customer",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      const validItems = invoiceItems.filter((it) => it.item_id !== 0 && it.quantity > 0);

      if (validItems.length === 0) {
        toast({
          title: "No Items",
          description: "Please add at least one item with quantity",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      const itemsPayload = validItems.map((it) => ({
        item_id: it.item_id,
        quantity: it.quantity,
        unit_price: it.unit_price,
        discount_percentage: it.discount_percentage,
        discount_amount: it.discount_amount,
        tax: it.tax,
      }));

      const payload = {
        customer_id: customer_id,
        invoice_date: invoice_date,
        remarks: remarks,
        total_amount: total_amount,
        company_id: null,
        branch_id: 2,
        items: itemsPayload,
      };

      await onSave(payload);
      onCancel();
    } catch (error) {
      console.error("Form submission failed", error);
      toast({
        title: "Error",
        description: "Failed to save sales invoice",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isDataLoaded) {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
        <Card className="w-full max-w-5xl mx-4">
          <CardHeader>
            <CardTitle>{editingInvoice ? "Edit Sales Invoice" : "Create Sales Invoice"}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Loading form data...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 overflow-y-auto">
      <div className="min-h-screen py-4 px-4">
        <Card className="w-full max-w-6xl mx-auto">
          <CardHeader className="sticky top-0 bg-white z-10 border-b">
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">
                {editingInvoice ? "Edit Sales Invoice" : "Create Sales Invoice"}
              </CardTitle>
              <Button type="button" variant="ghost" onClick={onCancel} className="h-8 w-8 p-0">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-2">
              {/* Invoice Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Customer Selection */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Customer *</Label>
                  <Popover open={customerOpen} onOpenChange={setCustomerOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        role="combobox"
                        className="w-full justify-between"
                      >
                        {customer_id && customer_name ? customer_name : "Select Customer"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0">
                      <Command>
                        <CommandInput placeholder="Search customer..." />
                        <CommandEmpty>No customer found</CommandEmpty>
                        <CommandGroup className="max-h-[300px] overflow-auto">
                          {customers.map((customer) => (
                            <CommandItem
                              key={customer.customer_id}
                              onSelect={() => {
                                setCustomerId(customer.customer_id);
                                setCustomerName(customer.customer_name);
                                setCustomerOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  customer_id === customer.customer_id ? "opacity-100" : "opacity-0"
                                )}
                              />
                              <Users className="mr-2 h-4 w-4" />
                              {customer.customer_name}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Invoice Date */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Invoice Date *</Label>
                  <div className="relative">
                    <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                    <input
                      type="date"
                      value={format(invoice_date, "yyyy-MM-dd")}
                      onChange={(e) => setInvoiceDate(e.target.value ? new Date(e.target.value) : new Date())}
                      className="w-full h-10 pl-10 pr-3 text-sm border rounded-md outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Remarks */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Remarks</Label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={2}
                  placeholder="Enter remarks..."
                />
              </div>

              {/* Items Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">Items</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addItemRow}>
                    <Plus className="h-4 w-4 mr-1" /> Add Item
                  </Button>
                </div>

                <div className="border rounded-md overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left w-[30%]">Item</th>
                          <th className="px-3 py-2 text-center w-[12%]">Quantity</th>
                          <th className="px-3 py-2 text-center w-[12%]">Unit Price</th>
                          <th className="px-3 py-2 text-center w-[12%]">Discount %</th>
                          <th className="px-3 py-2 text-center w-[12%]">Tax %</th>
                          <th className="px-3 py-2 text-right w-[15%]">Total</th>
                          <th className="px-3 py-2 text-center w-[7%]">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoiceItems.map((item, index) => (
                          <tr key={index} className="border-t">
                            <td className="px-3 py-2">
                              <Popover open={itemDropdown === index} onOpenChange={(open) => setItemDropdown(open ? index : null)}>
                                <PopoverTrigger asChild>
                                  <Button type="button" variant="outline" className="w-full justify-between text-sm">
                                    {item.item_name || "Select Item"}
                                    <ChevronsUpDown className="ml-2 h-3 w-3 opacity-50" />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[350px] p-0">
                                  <Command>
                                    <CommandInput placeholder="Search item..." />
                                    <CommandEmpty>No item found</CommandEmpty>
                                    <CommandGroup className="max-h-[250px] overflow-auto">
                                      {products.map((product) => (
                                        <CommandItem key={product.product_id} onSelect={() => handleSelectItem(index, product.product_id)}>
                                          <Check className={cn("mr-2 h-3 w-3", item.item_id === product.product_id ? "opacity-100" : "opacity-0")} />
                                          <Package className="mr-2 h-3 w-3" />
                                          <span>{product.item_name}</span>
                                          {product.uom_name && <span className="ml-2 text-xs text-gray-500">({product.uom_name})</span>}
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                  </Command>
                                </PopoverContent>
                              </Popover>
                            </td>
                            <td className="px-3 py-1">
                              <Input type="number" min={0} step="0.001" value={item.quantity || ""} onChange={(e) => handleChangeRow(index, "quantity", e.target.value)} className="text-center h-8" placeholder="Qty" />
                            </td>
                            <td className="px-3 py-1">
                              <Input type="number" min={0} step="0.001" value={item.unit_price || ""} onChange={(e) => handleChangeRow(index, "unit_price", e.target.value)} className="text-center h-8" placeholder="Price" />
                            </td>
                            <td className="px-3 py-1">
                              <Input type="number" min={0} max={100} step="0.001" value={item.discount_percentage || ""} onChange={(e) => handleChangeRow(index, "discount_percentage", e.target.value)} className="text-center h-8" placeholder="Disc %" />
                            </td>
                            <td className="px-3 py-1">
                              <Input type="number" min={0} max={100} step="0.001" value={item.tax || ""} onChange={(e) => handleChangeRow(index, "tax", e.target.value)} className="text-center h-8" placeholder="Tax %" />
                            </td>
                            <td className="px-3 py-1 text-right font-medium">{item.row_total.toFixed(2)}</td>
                            <td className="px-3 py-1 text-center">
                              {invoiceItems.length > 1 && (
                                <Button type="button" variant="ghost" size="sm" onClick={() => removeItemRow(index)}>
                                  <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-gray-50">
                        <tr className="border-t">
                          <td colSpan={5} className="px-3 py-2 text-right font-semibold">Total Amount:</td>
                          <td className="px-3 py-2 text-right font-bold text-lg">{total_amount.toFixed(2)}</td>
                          <td />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t sticky bottom-0 bg-white py-2">
                <Button type="button" variant="outline" onClick={onCancel} size="lg">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={
                    isSubmitting ||
                    !customer_id ||
                    invoiceItems.filter((i) => i.item_id !== 0 && i.quantity > 0).length === 0
                  }
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {editingInvoice ? "Updating..." : "Saving..."}
                    </>
                  ) : editingInvoice ? (
                    "Update Invoice"
                  ) : (
                    "Create Invoice"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// ==================== MAIN SALES INVOICE COMPONENT ====================
const SalesInvoice: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<SalesInvoice | null>(null);
  const [salesInvoices, setSalesInvoices] = useState<SalesInvoice[]>([]);
  const [startDate, setStartDate] = useState<string>(() => new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().split("T")[0]);
  const [dateFilterApplied, setDateFilterApplied] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedInvoices, setSelectedInvoices] = useState<number[]>([]);
  const [companyData, setCompanyData] = useState<CompanyData | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<SalesInvoice | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);

  const permissions = JSON.parse(sessionStorage.getItem("role_permissions") || "{}");

  const loadCompanyImage = async () => {
    try {
      const data = await getCompanyimg();
      if (data && data.length > 0) {
        setCompanyData(data[0]);
      }
    } catch (error) {
      console.error("Error loading company image", error);
    }
  };

  useEffect(() => {
    loadSalesInvoices(startDate, endDate);
    loadCompanyImage();
  }, []);

  const loadSalesInvoices = async (from?: string, to?: string) => {
    setIsLoading(true);
    try {
      const data = await getSaleInvoices(from, to);
      setSalesInvoices(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error loading sales invoices", error);
      setSalesInvoices([]);
      toast({
        title: "Error",
        description: "Failed to load sales invoices.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const totalSIs = salesInvoices.length;
  const createdSIs = salesInvoices.filter((invoice) => invoice?.status === "CREATED").length;
  const totalValue = salesInvoices.reduce((sum, invoice) => sum + Number(invoice?.total_amount || 0), 0);

  const handleApproveInvoices = async () => {
    if (selectedInvoices.length === 0) {
      toast({ title: "No Invoices Selected", description: "Please select at least one invoice to approve.", duration: 4000 });
      return;
    }

    const selectedInvoiceData = filteredSI.filter((invoice) => selectedInvoices.includes(invoice.sales_invoice_id));
    const invalidInvoices = selectedInvoiceData.filter((invoice) => invoice.status !== "CREATED");

    if (invalidInvoices.length > 0) {
      toast({ title: "Invalid Selection", description: `Cannot approve ${invalidInvoices.length} invoice(s) because they are not in CREATED status.`, duration: 5000, variant: "destructive" });
      return;
    }

    try {
      await approveSaleInvoices(selectedInvoices);
      toast({ title: "Approved", description: `${selectedInvoices.length} invoice(s) approved successfully.`, duration: 3000 });
      setSelectedInvoices([]);
      loadSalesInvoices(startDate, endDate);
    } catch (error) {
      toast({ title: "Error", description: "Failed to approve selected invoices.", variant: "destructive" });
    }
  };

  const handleUnapproveInvoices = async () => {
    if (selectedInvoices.length === 0) {
      toast({ title: "No Invoices Selected", description: "Please select at least one invoice to unapprove.", duration: 4000 });
      return;
    }

    const selectedInvoiceData = filteredSI.filter((invoice) => selectedInvoices.includes(invoice.sales_invoice_id));
    const invalidInvoices = selectedInvoiceData.filter((invoice) => invoice.status !== "APPROVED" && invoice.status !== "CLOSED");

    if (invalidInvoices.length > 0) {
      toast({ title: "Invalid Selection", description: `Cannot unapprove ${invalidInvoices.length} invoice(s) because they are not in APPROVED or CLOSED status.`, duration: 5000, variant: "destructive" });
      return;
    }

    const confirmed = window.confirm(`Are you sure you want to unapprove ${selectedInvoices.length} sales invoice(s)?`);
    if (!confirmed) return;

    try {
      await unapproveSaleInvoices(selectedInvoices);
      toast({ title: "Unapproved", description: `${selectedInvoices.length} invoice(s) unapproved successfully.`, duration: 3000 });
      setSelectedInvoices([]);
      loadSalesInvoices(startDate, endDate);
    } catch (error) {
      toast({ title: "Error", description: "Failed to unapprove selected invoices.", variant: "destructive" });
    }
  };

  const handleApplyDateFilter = () => {
    if (!startDate || !endDate) {
      toast({ title: "Warning", description: "Please select both start and end dates", variant: "destructive" });
      return;
    }
    setDateFilterApplied(true);
    loadSalesInvoices(startDate, endDate);
  };

  const handleClearDateFilter = () => {
    const today = new Date().toISOString().split("T")[0];
    setStartDate(today);
    setEndDate(today);
    setDateFilterApplied(false);
    loadSalesInvoices(today, today);
  };

  const handleViewInvoice = (sales_invoice_id: number) => {
    const selectedSI = salesInvoices.find((si) => si?.sales_invoice_id === sales_invoice_id);
    if (selectedSI) {
      setViewingInvoice(selectedSI);
      setViewDialogOpen(true);
    }
  };

  const handleEditInvoice = (sales_invoice_id: number) => {
    const selectedSI = salesInvoices.find((si) => si?.sales_invoice_id === sales_invoice_id);
    if (selectedSI && selectedSI.status === "CREATED") {
      setEditingInvoice(selectedSI);
      setShowForm(true);
    } else {
      toast({ title: "Cannot Edit", description: "Only invoices with CREATED status can be edited.", variant: "destructive" });
    }
  };

  const handleDeleteInvoice = async (sales_invoice_id: number) => {
    if (!window.confirm("Are you sure you want to delete this invoice?")) return;
    try {
      await deleteSalesInvoice(sales_invoice_id);
      toast({ title: "Deleted", description: "Invoice deleted successfully!" });
      loadSalesInvoices(startDate, endDate);
    } catch (error: any) {
      toast({ title: "Error", description: `Failed to delete invoice: ${error?.message ?? error}`, variant: "destructive" });
    }
  };

  const handleSaveInvoice = async (data: any) => {
    try {
      if (editingInvoice) {
        await updateSalesInvoice(
          editingInvoice.sales_invoice_id,
          data.customer_id,
          data.invoice_date,
          data.remarks,
          data.total_amount,
          data.company_id,
          data.branch_id,
          data.items
        );
        toast({ title: "Updated", description: "Sales invoice updated successfully!" });
      } else {
        await createSalesInvoice(
          data.customer_id,
          data.invoice_date,
          data.remarks,
          data.total_amount,
          data.company_id,
          data.branch_id,
          data.items
        );
        toast({ title: "Created", description: "Sales invoice created successfully!" });
      }
      setShowForm(false);
      setEditingInvoice(null);
      loadSalesInvoices(startDate, endDate);
    } catch (error) {
      console.error("Error saving Sales Invoice", error);
      toast({ title: "Error", description: "Failed to save Sales Invoice", variant: "destructive" });
      throw error;
    }
  };

  const toggleSelectInvoice = (sales_invoice_id: number) => {
    setSelectedInvoices((prev) => prev.includes(sales_invoice_id) ? prev.filter((id) => id !== sales_invoice_id) : [...prev, sales_invoice_id]);
  };

  const toggleSelectAll = () => {
    const createdInvoices = filteredSI.filter((inv) => inv.status === "CREATED");
    if (selectedInvoices.length === createdInvoices.length && createdInvoices.length > 0) {
      setSelectedInvoices([]);
    } else {
      setSelectedInvoices(createdInvoices.map((inv) => inv.sales_invoice_id));
    }
  };

  const handlePrint = (invoice: SalesInvoice) => {
    if (!invoice) return;

    const printWindow = window.open("", "_blank", "width=800,height=1000");
    const invoiceDate = new Date(invoice.invoice_date);
    const formattedDate = `${invoiceDate.getDate()}-${invoiceDate.toLocaleString("default", { month: "short" })}-${String(invoiceDate.getFullYear()).slice(-2)}`;
    const grandTotal = Number(invoice.total_amount || 0);
    const customerDisplay = invoice.customer_name || "Walk In Customer";

    const logoSource = companyData?.image ? companyData.image : "/logo.jpeg";
    const companyName = companyData?.company_name || "";
    const companyAddress = companyData?.address || "";
    const companyPhone = companyData?.phone || "";
    const companyEmail = companyData?.email || "";

    const printContent = `
      <html>
        <head>
          <title>Sales Invoice #${invoice.sales_invoice_no}</title>
          <style>
            body { font-family: 'Times New Roman', serif; font-size: 12px; margin: 30px; }
            .header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 10px; }
            .logo img { width: 100px; height: auto; max-height: 80px; object-fit: contain; }
            .title { text-align: center; flex: 1; }
            .title h2 { margin: 0; }
            .title h4 { margin: 2px 0; text-decoration: underline; }
            .company-details { font-size: 11px; color: #666; margin-top: 5px; }
            .top-bar { display: flex; justify-content: space-between; margin: 10px 0 4px 0; font-size: 13px; font-weight: bold; }
            table { width: 100%; border-collapse: collapse; }
            .details-table td { border: 1px solid #000; padding: 4px; }
            .main-table th, .main-table td { border: 1px solid #000; padding: 8px; text-align: center; }
            .footer { margin-top: 24px; font-size: 15px; font-weight: bold; }
            .signature-section { margin-top: 40px; display: flex; justify-content: space-between; }
            .signature-box { width: 45%; text-align: center; padding-top: 40px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo"><img src="${logoSource}" alt="Logo" onerror="this.src='/logo.jpeg';" /></div>
            <div class="title">
              <h2>${companyName}</h2>
              <div class="company-details">${companyAddress} ${companyPhone} ${companyEmail}</div>
              <h4>SALES INVOICE</h4>
            </div>
          </div>
          <div class="top-bar">
            <div>Date: ${formattedDate}</div>
            <div>Invoice No: ${invoice.sales_invoice_no}</div>
          </div>
          <table class="details-table">
            <tr><td><strong>Customer:</strong> ${customerDisplay}</td></tr>
            ${invoice.remarks ? `<tr><td><strong>Remarks:</strong> ${invoice.remarks}</td></tr>` : ""}
          </table>
          <table class="main-table">
            <thead><tr><th>Sr#</th><th>Item Name</th><th>Quantity</th><th>Price</th><th>Total</th></tr></thead>
            <tbody>
              ${(invoice.items || []).map((item, index) => `
                <tr>
                  <td>${index + 1}</td>
                  <td class="text-left">${item.item_name || ""}</td>
                  <td>${item.quantity}</td>
                  <td>${(item.unit_price || 0).toFixed(2)}</td>
                  <td>${(item.quantity * (item.unit_price || 0)).toFixed(2)}</td>
                </tr>
              `).join("")}
              <tr><td colspan="4" style="text-align:right; font-weight:bold;">Grand Total:</td><td>${grandTotal.toFixed(2)}</td></tr>
            </tbody>
          </table>
          <div class="signature-section">
            <div class="signature-box">Created by: ${invoice.created_by || ""}</div>
            <div class="signature-box">Approved by: ${invoice.updated_by || ""}</div>
          </div>
          <script>window.onload = function() { window.print(); setTimeout(() => window.close(), 500); };</script>
        </body>
      </html>
    `;

    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
    }
  };

  const filteredSI = salesInvoices.filter((si) => {
    if (!si) return false;
    const term = searchTerm.toLowerCase();
    const customerName = si.customer_name || "Walk In Customer";
    return customerName.toLowerCase().includes(term) || (si.branch_name || "").toLowerCase().includes(term) || (si.sales_invoice_no?.toString() || "").includes(term);
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "CREATED": return "bg-yellow-100 text-yellow-800";
      case "APPROVED": return "bg-green-100 text-green-800";
      case "CLOSED": return "bg-purple-600 text-white";
      case "CANCELLED": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading && !salesInvoices.length) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="animate-spin rounded-full h-12 w-12 mx-auto" />
          <p className="mt-4 text-gray-600">Loading invoices...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-gray-600">Total Invoices</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{totalSIs}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-gray-600">Created Invoices</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-green-600">{createdSIs}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-gray-600">Total Value</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{totalValue.toLocaleString()}</div></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5" />Sales Invoices</CardTitle>
            <div className="flex gap-2">
              {selectedInvoices.length > 0 && (
                <>
                  {permissions.sales_approve === 1 && (
                    <Button className="bg-green-600 hover:bg-green-700" onClick={handleApproveInvoices}>
                      <Check className="h-4 w-4 mr-1" />Approve ({selectedInvoices.filter(id => filteredSI.find(i => i.sales_invoice_id === id)?.status === "CREATED").length})
                    </Button>
                  )}
                  {permissions.sales_unapprove === 1 && (
                    <Button className="bg-orange-600 hover:bg-orange-700" onClick={handleUnapproveInvoices}>
                      <X className="h-4 w-4 mr-1" />Unapprove ({selectedInvoices.filter(id => {const inv = filteredSI.find(i => i.sales_invoice_id === id); return inv?.status === "APPROVED" || inv?.status === "CLOSED";}).length})
                    </Button>
                  )}
                </>
              )}
              {permissions.sales_create === 1 && (
                <Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4 mr-1" />Create</Button>
              )}
            </div>
          </div>

          <div className="relative mt-4">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input placeholder="Search by Customer, Branch or Invoice No..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
          </div>

          <div className="flex gap-4 mt-4">
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-40" />
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-40" />
            <Button onClick={handleApplyDateFilter} disabled={isLoading}>{isLoading ? "Loading..." : "Apply Filter"}</Button>
            {dateFilterApplied && <Button onClick={handleClearDateFilter} variant="outline">Clear Filter</Button>}
          </div>
        </CardHeader>

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]"><input type="checkbox" checked={filteredSI.filter(i => i.status === "CREATED").length > 0 && selectedInvoices.length === filteredSI.filter(i => i.status === "CREATED").length} onChange={toggleSelectAll} /></TableHead>
                <TableHead>Invoice No</TableHead>
                <TableHead>Invoice Date</TableHead>
                <TableHead>Customer Name</TableHead>
                <TableHead>Total Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSI.length > 0 ? filteredSI.map((si) => (
                <TableRow key={si.sales_invoice_id}>
                  <TableCell>{["CREATED", "APPROVED", "CLOSED"].includes(si.status) && <input type="checkbox" checked={selectedInvoices.includes(si.sales_invoice_id)} onChange={() => toggleSelectInvoice(si.sales_invoice_id)} />}</TableCell>
                  <TableCell>{si.sales_invoice_no}</TableCell>
                  <TableCell>{si.invoice_date ? new Date(si.invoice_date).toLocaleDateString() : ""}</TableCell>
                  <TableCell>{si.customer_name || "Walk In Customer"}</TableCell>
                  <TableCell>Rs {si.total_amount || "0.00"}</TableCell>
                  <TableCell><Badge className={getStatusColor(si.status)}>{si.status}</Badge></TableCell>
                  <TableCell className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleViewInvoice(si.sales_invoice_id)}><Eye className="h-4 w-4" /></Button>
                    <Button size="sm" variant="outline" onClick={() => handlePrint(si)}><Printer className="h-4 w-4" /></Button>
                    {si.status === "CREATED" && <Button size="sm" variant="outline" onClick={() => handleEditInvoice(si.sales_invoice_id)}><Edit className="h-4 w-4" /></Button>}
                    {si.status === "CREATED" && <Button size="sm" variant="destructive" onClick={() => handleDeleteInvoice(si.sales_invoice_id)}><Trash2 className="h-4 w-4" /></Button>}
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow><TableCell colSpan={7} className="text-center py-8">{isLoading ? "Loading..." : "No invoices found"}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Sales Invoice Details</DialogTitle></DialogHeader>
          {viewingInvoice && (
            <>
              <table className="w-full border mb-4 text-sm">
                <tbody>
                  <tr><td className="p-2 font-medium border">Invoice Number</td><td className="p-2 border">{viewingInvoice.sales_invoice_no}</td></tr>
                  <tr><td className="p-2 font-medium border">Invoice Date</td><td className="p-2 border">{new Date(viewingInvoice.invoice_date).toLocaleDateString()}</td></tr>
                  <tr><td className="p-2 font-medium border">Customer Name</td><td className="p-2 border">{viewingInvoice.customer_name || "Walk In Customer"}</td></tr>
                  <tr><td className="p-2 font-medium border">Status</td><td className="p-2 border"><Badge className={getStatusColor(viewingInvoice.status)}>{viewingInvoice.status}</Badge></td></tr>
                  <tr><td className="p-2 font-medium border">Remarks</td><td className="p-2 border">{viewingInvoice.remarks || "No remarks"}</td></tr>
                  <tr><td className="p-2 font-medium border">Total Amount</td><td className="p-2 border font-bold">Rs {Number(viewingInvoice.total_amount || 0).toFixed(2)}</td></tr>
                </tbody>
              </table>
              <h3 className="font-semibold mb-2">Items</h3>
              <table className="w-full border text-sm">
                <thead className="bg-gray-100"><tr><th className="p-2 border">Item Name</th><th className="p-2 border">Quantity</th><th className="p-2 border">Unit Price</th><th className="p-2 border">Discount %</th><th className="p-2 border">Tax %</th><th className="p-2 border">Total</th></tr></thead>
                <tbody>{(viewingInvoice.items || []).map((item, idx) => (<tr key={idx}><td className="p-2 border">{item.item_name}</td><td className="p-2 border">{item.quantity}</td><td className="p-2 border">{item.unit_price?.toFixed(2)}</td><td className="p-2 border">{item.discount_percentage}%</td><td className="p-2 border">{item.tax}%</td><td className="p-2 border">{item.row_total?.toFixed(2)}</td></tr>))}</tbody>
              </table>
            </>
          )}
        </DialogContent>
      </Dialog>

      {showForm && <SalesInvoiceForm editingInvoice={editingInvoice} onSave={handleSaveInvoice} onCancel={() => { setShowForm(false); setEditingInvoice(null); }} />}
    </div>
  );
};

export default SalesInvoice;