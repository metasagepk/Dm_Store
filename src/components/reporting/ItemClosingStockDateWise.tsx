import React, { useEffect, useState, useRef, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import {
  Package,
  ChevronsUpDown,
  Check,
  Search,
  Printer,
  ArrowUp,
  TrendingUp,
  ShoppingCart,
  DollarSign,
  AlertCircle,
  Calendar,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import DMStoreLogo from "@/assets/DMlogo.jpeg";

interface StockItem {
  item_id: string;
  item_name: string;
  stock_quantity: string;
  purchase_rate: string;
  stock_amount: string;
}

interface StockSummary {
  totalItems: number;
  totalQuantity: number;
  totalAmount: number;
  averageRate: number;
  lowStockItems: number;
}

const ItemClosingStockDateWise = () => {
  const [stockData, setStockData] = useState<StockItem[]>([]);
  const [filteredStockData, setFilteredStockData] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [showScrollToTop, setShowScrollToTop] = useState(false);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [summary, setSummary] = useState<StockSummary>({
    totalItems: 0,
    totalQuantity: 0,
    totalAmount: 0,
    averageRate: 0,
    lowStockItems: 0,
  });

  const printRef = useRef<HTMLDivElement>(null);

  // Get today's date in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Get first day of current month
  const getFirstDayOfMonth = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}-01`;
  };

  // Set default dates on component mount
  useEffect(() => {
    setStartDate(getFirstDayOfMonth());
    setEndDate(getTodayDate());
  }, []);

  // Fetch stock data with date filters
  const fetchStockData = async () => {
    if (!startDate || !endDate) {
      setError("Please select both start and end dates");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const requestBody: any = {
        operation: 1,
      };

      // Add date filters if provided
      if (startDate) {
        requestBody.start_date = startDate;
      }
      if (endDate) {
        requestBody.end_date = endDate;
      }

      const response = await fetch("http://84.16.235.111:2161/api/item-closing-stock-datewise", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const safeData = Array.isArray(data) ? data : [];
      setStockData(safeData);
      setFilteredStockData(safeData);
      calculateSummary(safeData);
    } catch (err) {
      console.error("Failed to fetch stock data:", err);
      setError("Failed to load stock data");
      setStockData([]);
      setFilteredStockData([]);
    } finally {
      setLoading(false);
    }
  };

  // Calculate summary statistics
  const calculateSummary = (data: StockItem[]) => {
    const totalItems = data.length;
    const totalQuantity = data.reduce((sum, item) => {
      const qty = parseFloat(item?.stock_quantity || "0");
      return sum + (isNaN(qty) ? 0 : qty);
    }, 0);

    const totalAmount = data.reduce((sum, item) => {
      const amount = parseFloat(item?.stock_amount || "0");
      return sum + (isNaN(amount) ? 0 : amount);
    }, 0);

    const totalRate = data.reduce((sum, item) => {
      const rate = parseFloat(item?.purchase_rate || "0");
      return sum + (isNaN(rate) ? 0 : rate);
    }, 0);

    const averageRate = totalItems > 0 ? totalRate / totalItems : 0;

    const lowStockItems = data.filter((item) => {
      const qty = parseFloat(item?.stock_quantity || "0");
      return !isNaN(qty) && qty < 10;
    }).length;

    setSummary({
      totalItems,
      totalQuantity,
      totalAmount,
      averageRate,
      lowStockItems,
    });
  };

  // Filter function to search by Item Name
  const filterStockData = (data: StockItem[], term: string) => {
    if (!term.trim()) {
      return data;
    }

    const lowercasedTerm = term.toLowerCase();

    return data.filter((item) => {
      const itemName = item?.item_name?.toLowerCase() || "";
      return itemName.includes(lowercasedTerm);
    });
  };

  // Filter stock data based on search term
  useEffect(() => {
    const filtered = filterStockData(stockData, searchTerm);
    setFilteredStockData(filtered);
    calculateSummary(filtered);
  }, [searchTerm, stockData]);

  const formatNumber = (value: string | number) => {
    if (!value) return "0";

    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numValue)) return "0";
    if (numValue === 0) return "0";

    return numValue.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatCurrency = (value: string | number) => {
    if (!value) return " 0";

    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numValue)) return " 0";
    if (numValue === 0) return " 0";

    return `  ${numValue.toLocaleString("en-IN", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    })}`;
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const checkScrollTop = useCallback(() => {
    if (!showScrollToTop && window.scrollY > 400) {
      setShowScrollToTop(true);
    } else if (showScrollToTop && window.scrollY <= 400) {
      setShowScrollToTop(false);
    }
  }, [showScrollToTop]);

  useEffect(() => {
    window.addEventListener("scroll", checkScrollTop);
    return () => {
      window.removeEventListener("scroll", checkScrollTop);
    };
  }, [checkScrollTop]);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Function to determine stock quantity color
  const getStockQuantityColor = (quantity: string) => {
    if (!quantity) return "text-gray-500";

    const numQuantity = parseFloat(quantity);
    if (isNaN(numQuantity)) return "text-gray-500";

    return numQuantity < 10
      ? "text-red-600 font-bold"
      : "text-green-600 font-bold";
  };

  const handlePrint = () => {
    if (!printRef.current) return;

    const printContent = printRef.current.innerHTML;
    const originalContent = document.body.innerHTML;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const headerBgColor = "#8f8f8fff";

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Item Closing Stock - DM Store</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
            
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            
            body {
              font-family: 'Inter', sans-serif;
              background: white;
              color: #111827;
              line-height: 1.5;
              padding: 10px;
              font-size: 14px;
            }
            
            .print-container {
              max-width: 100%;
              background: white;
              padding: 0px;
            }
            
            .print-header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              margin-bottom: 10px;
              padding-bottom: 10px;
              padding-top: 5px;
              border-bottom: 2px solid #000000;
            }
            
            .logo-section {
              flex: 1;
            }

            .logo-placeholder {
              width: 80px;
              height: 80px;
              border: none;
              display: flex;
              align-items: center;
              justify-content: flex-start;
            }

            .logo-placeholder img {
              width: 80px;
              height: 80px;
              object-fit: contain;
            }
            
            .company-info {
              flex: 2;
              text-align: center;
            }
            
            .company-name {
              font-size: 28px;
              font-weight: 700;
              color: #111827;
              margin-bottom: 4px;
            }
            
            .report-title {
              font-size: 20px;
              font-weight: 600;
              color: #374151;
            }
            
            .header-spacer {
              flex: 1;
            }

            .date-range {
              text-align: center;
              font-size: 14px;
              color: #6b7280;
              margin: 8px 0 16px 0;
              font-weight: 500;
            }

            .date-range span {
              font-weight: 600;
              color: #111827;
            }

            .summary-cards {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 12px;
              margin: 16px 0 20px 0;
            }

            .summary-card {
              background: #f8fafc;
              padding: 12px;
              border-radius: 6px;
              border: 1px solid #e2e8f0;
              text-align: center;
            }

            .summary-card .label {
              font-size: 11px;
              color: #6b7280;
              font-weight: 500;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }

            .summary-card .value {
              font-size: 18px;
              font-weight: 700;
              color: #111827;
              margin-top: 4px;
            }

            .summary-card .value.blue { color: #2563eb; }
            .summary-card .value.green { color: #16a34a; }
            .summary-card .value.purple { color: #7c3aed; }
            .summary-card .value.orange { color: #ea580c; }
            
            .search-info {
              margin-top: 5px;
              margin-bottom: 20px;
              padding: 12px;
              background: #f8fafc;
              border-radius: 6px;
              border: 1px solid #e2e8f0;
              text-align: center;
              font-size: 14px;
              font-weight: 500;
              color: #4b5563;
            }
            
            .search-term {
              font-weight: 600;
              color: #111827;
              margin-left: 8px;
            }
            
            .print-table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 16px;
              font-size: 12px;
              border: 2px solid #000000;
            }
            
            .print-table th {
              background: ${headerBgColor} !important;
              padding: 12px 8px;
              text-align: left;
              font-weight: 700;
              color: white !important;
              border-bottom: 2px solid #000000;
              border-right: 1px solid #333333;
              font-size: 11px;
            }
            
            .print-table th:last-child {
              border-right: none;
            }
            
            .print-table td {
              padding: 10px 8px;
              border-bottom: 1px solid #000000;
              border-right: 1px solid #000000;
              color: #111827;
              font-weight: 500;
            }
            
            .print-table td:last-child {
              border-right: none;
            }
            
            .print-table tr:nth-child(even) {
              background: #f9fafb;
            }

            .print-table .total-row {
              background: #f1f5f9 !important;
              font-weight: 700;
              border-top: 2px solid #000000;
            }

            .print-table .total-row td {
              border-top: 2px solid #000000;
              font-weight: 700;
            }
            
            .text-right {
              text-align: right;
            }
            
            .text-center {
              text-align: center;
            }
            
            .numeric-value {
              font-family: 'Courier New', monospace;
              font-weight: 600;
            }
            
            .no-data {
              text-align: center;
              padding: 40px 20px;
              color: #6b7280;
              font-style: italic;
              background: #f9fafb;
            }
            
            .print-footer {
              margin-top: 24px;
              padding-top: 16px;
              border-top: 2px solid #000000;
              text-align: center;
              color: #374151;
              font-size: 12px;
              font-weight: 500;
            }

            .bold-numeric {
              font-family: 'Courier New', monospace;
              font-weight: 700 !important;
              font-size: 11px;
            }
            
            .stock-low {
              color: #dc2626 !important;
              font-weight: 700 !important;
            }
            
            .stock-ok {
              color: #16a34a !important;
              font-weight: 700 !important;
            }
            
            @media print {
              body {
                padding: 0;
                margin: 0;
                font-size: 12px;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
              
              .print-container {
                padding: 5px;
              }
              
              .print-table {
                font-size: 10px;
                border: 2px solid #000000 !important;
              }
              
              .print-table th {
                background: ${headerBgColor} !important;
                color: white !important;
                border-bottom: 2px solid #000000 !important;
                border-right: 1px solid #333333 !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
              
              .print-table td {
                padding: 8px 6px;
                border-bottom: 1px solid #000000 !important;
                border-right: 1px solid #000000 !important;
              }
              
              .print-table th:last-child {
                border-right: none !important;
              }
              
              .print-table td:last-child {
                border-right: none !important;
              }
              
              .company-name {
                font-size: 24px;
              }
              
              .report-title {
                font-size: 18px;
              }

              .bold-numeric {
                font-weight: 700 !important;
                font-size: 10px;
              }
              
              .stock-low, .stock-ok {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }

              .summary-cards {
                break-inside: avoid;
              }
            }
          </style>
        </head>
        <body>
          <div class="print-container">
            <div class="print-header">
              <div class="logo-section">
                <div class="logo-placeholder">
                  <img src="${DMStoreLogo}" alt="Company Logo" />
                </div>
              </div>
              <div class="company-info">                                                                         
                <div class="company-name">DM Store</div>
                <div class="report-title">Item Closing Stock Report</div>
              </div>
              <div class="header-spacer"></div>
            </div>

            <div class="date-range">
              Period: <span>${formatDate(startDate)}</span> to <span>${formatDate(endDate)}</span>
            </div>

            <div class="summary-cards">
              <div class="summary-card">
                <div class="label">Total Stock Quantity</div>
                <div class="value green">${formatNumber(summary.totalQuantity)}</div>
              </div>
              <div class="summary-card">
                <div class="label">Total Stock Value</div>
                <div class="value purple">${formatCurrency(summary.totalAmount)}</div>
              </div>
              <div class="summary-card">
                <div class="label">Low Stock Items</div>
                <div class="value orange">${summary.lowStockItems}</div>
              </div>
            </div>

            ${
              searchTerm
                ? `
              <div class="search-info">
                Showing results for: <span class="search-term">"${searchTerm}"</span>
                (${filteredStockData.length} items found)
              </div>
            `
                : ""
            }

            <table class="print-table">
              <thead>
                <tr>
                  <th>Item Name</th>
                  <th>Stock Quantity</th>
                  <th>Purchase Rate</th>
                  <th>Stock Amount</th>
                </tr>
              </thead>
              <tbody>
                ${
                  filteredStockData.length > 0
                    ? filteredStockData
                        .map((item) => {
                          const stockClass =
                            parseFloat(item?.stock_quantity || "0") < 10
                              ? "stock-low"
                              : "stock-ok";
                          const safeItemName = item?.item_name || "N/A";
                          const safeStockQuantity = item?.stock_quantity || "0";
                          const safePurchaseRate = item?.purchase_rate || "0";
                          const safeStockAmount = item?.stock_amount || "0";

                          return `
                        <tr>
                          <td>${safeItemName}</td>
                          <td class="text-right numeric-value bold-numeric ${stockClass}">${formatNumber(safeStockQuantity)}</td>
                          <td class="text-right numeric-value">${formatCurrency(safePurchaseRate)}</td>
                          <td class="text-right numeric-value">${formatCurrency(safeStockAmount)}</td>
                        </tr>
                      `;
                        })
                        .join("")
                    : `
                    <tr>
                      <td colspan="4" class="no-data">
                        ${searchTerm ? "No stock items found matching your search." : "No stock items found."}
                      </td>
                    </tr>
                  `
                }
                ${
                  filteredStockData.length > 0
                    ? `
                    <tr class="total-row">
                      <td><strong>TOTAL</strong></td>
                      <td class="text-right numeric-value"><strong>${formatNumber(summary.totalQuantity)}</strong></td>
                      <td class="text-right numeric-value"><strong>${' - '}</strong></td>
                      <td class="text-right numeric-value"><strong>${formatCurrency(summary.totalAmount)}</strong></td>
                    </tr>
                  `
                    : ""
                }
              </tbody>
            </table>

           
          </div>
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  // Fetch data when dates change
  useEffect(() => {
    if (startDate && endDate) {
      fetchStockData();
    }
  }, [startDate, endDate]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
  };

  const clearSearch = () => {
    setSearchTerm("");
  };

  return (
    <div className="space-y-6 p-6">
      <Card className="bg-white/80 backdrop-blur-sm shadow-lg">
 <CardHeader>
  {/* Header */}
  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
    <CardTitle className="flex items-center gap-2">
      <Package className="h-5 w-5" />
      Item Closing Stock
    </CardTitle>

    <Button
      onClick={handlePrint}
      disabled={loading}
      className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white"
    >
      <Printer className="h-4 w-4" />
      Print Report
    </Button>
  </div>

  {/* Filters */}
  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">

    {/* Start Date */}
    <div className="md:col-span-3">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Start Date
      </label>
      <div className="relative">
        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="pl-10"
        />
      </div>
    </div>

    {/* End Date */}
    <div className="md:col-span-3">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        End Date
      </label>
      <div className="relative">
        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="pl-10"
        />
      </div>
    </div>

    {/* Search */}
    <div className="md:col-span-5">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Search Item
      </label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search by item name..."
          value={searchTerm}
          onChange={handleSearchChange}
          className="pl-10 pr-10"
        />

        {searchTerm && (
          <button
            onClick={clearSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        )}
      </div>
    </div>

    {/* Refresh */}
    <div className="md:col-span-1 flex justify-end">
      <Button
        onClick={fetchStockData}
        variant="outline"
        size="icon"
        disabled={loading}
        className="h-10 w-10"
        title="Refresh"
      >
        <RefreshCw
          className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
        />
      </Button>
    </div>

  </div>

  {/* Search Info */}
  {searchTerm && (
    <div className="flex justify-end mt-3">
      <span className="text-sm text-gray-600">
        Showing {filteredStockData.length} of {stockData.length} items
        {filteredStockData.length === 0 && " - No matches found"}
      </span>
    </div>
  )}
</CardHeader>

        {/* Summary Cards Section */}
        <CardContent>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-green-700 font-medium">Total Stock Quantity</p>
                    <p className="text-2xl font-bold text-green-900">{formatNumber(summary.totalQuantity)}</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-purple-700 font-medium">Total Stock Value</p>
                    <p className="text-2xl font-bold text-purple-900">{formatCurrency(summary.totalAmount)}</p>
                  </div>
                  <DollarSign className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-orange-700 font-medium">Low Stock Items</p>
                    <p className="text-2xl font-bold text-orange-900">{summary.lowStockItems}</p>
                  </div>
                  <AlertCircle className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Table Section */}
          {loading && (
            <div className="text-center py-4">Loading stock data...</div>
          )}

          {error && (
            <div className="text-center py-4 text-red-500">{error}</div>
          )}

          {!loading && !error && (
            <div ref={printRef} className="space-y-8">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-black hover:bg-black">
                      <TableHead className="font-bold text-white bg-black">
                        Item Name
                      </TableHead>
                      <TableHead className="font-bold text-white bg-black text-right">
                        Stock Quantity
                      </TableHead>
                      <TableHead className="font-bold text-white bg-black text-right">
                        Purchase Rate
                      </TableHead>
                      <TableHead className="font-bold text-white bg-black text-right">
                        Stock Amount
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStockData.length > 0 ? (
                      <>
                        {filteredStockData.map((item) => {
                          const safeItemName = item?.item_name || "N/A";
                          const safeStockQuantity = item?.stock_quantity || "0";
                          const safePurchaseRate = item?.purchase_rate || "0";
                          const safeStockAmount = item?.stock_amount || "0";

                          return (
                            <TableRow
                              key={item?.item_id || Math.random().toString()}
                              className="hover:bg-gray-50"
                            >
                              <TableCell className="font-medium">
                                {safeItemName}
                              </TableCell>
                              <TableCell
                                className={`text-right font-mono font-bold ${getStockQuantityColor(safeStockQuantity)}`}
                              >
                                {formatNumber(safeStockQuantity)}
                              </TableCell>
                              <TableCell className="text-right font-mono">
                                {formatCurrency(safePurchaseRate)}
                              </TableCell>
                              <TableCell className="text-right font-mono font-bold text-blue-700">
                                {formatCurrency(safeStockAmount)}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                        {/* Total Row */}
                        <TableRow className="bg-gray-100 hover:bg-gray-100 font-bold border-t-2 border-black">
                          <TableCell className="font-bold text-base">TOTAL</TableCell>
                          <TableCell className="text-right font-mono font-bold text-base">
                            {formatNumber(summary.totalQuantity)}
                          </TableCell>
                          <TableCell className="text-right font-mono font-bold text-base">
                           {" - "}
                          </TableCell>
                          <TableCell className="text-right font-mono font-bold text-base text-blue-800">
                            {formatCurrency(summary.totalAmount)}
                          </TableCell>
                        </TableRow>
                      </>
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="text-center text-gray-500 py-8"
                        >
                          {searchTerm
                            ? "No stock items found matching your search."
                            : "No stock data available for the selected date range."}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {showScrollToTop && (
        <Button
          onClick={scrollToTop}
          size="icon"
          className="fixed bottom-6 right-6 z-50 rounded-full shadow-lg 
                                   bg-blue-500 hover:bg-blue-600 transition-opacity duration-300"
          aria-label="Scroll to top"
        >
          <ArrowUp className="h-5 w-5" />
        </Button>
      )}
    </div>
  );
};

export default ItemClosingStockDateWise;