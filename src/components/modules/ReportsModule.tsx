import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Package, Calendar, BookOpen, Users, DollarSign, LineChart as LineChartIcon, PieChart as PieChartIcon } from 'lucide-react';
import CustomerLedger from '../reporting/CustomerLedger';
import VendorLedger from '../reporting/Vendorsledger';
import StockReport from '../reporting/StockReport';
import ItemProfitLossReport from '../reporting/ItemProfitLossReport';
import AllCustomersLedger from '../reporting/AllCustomersLedger';
import PLReport from '../reporting/PLReport';
import ItemClosingStock from '../reporting/ItemClosingStock';
import ItemClosingStockDateWise from '../reporting/ItemClosingStockDateWise';

const ReportsModule: React.FC = () => {
    
    // Initialize activeTab from Session Storage
    const [activeTab, setActiveTab] = useState(() => {
        return sessionStorage.getItem('reportsActiveTab') || 'stock-section';
    });

    // Save activeTab to Session Storage whenever it changes
    useEffect(() => {
        sessionStorage.setItem('reportsActiveTab', activeTab);
    }, [activeTab]);

    const blueTabClass = "bg-primary text-secondary transition-colors data-[state=active]:bg-blue-600 ";

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Reporting & Analytics</h1>
                <Badge variant="outline" className="bg-blue-50">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    Analytics Active
                </Badge>
            </div>

            {/* Main Tabs for Sections */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3 gap-1 bg-transparent">
                    {/* Stock Section */}
                    <TabsTrigger 
                        value="stock-section"
                        className={blueTabClass}
                    >
                        <Package className="h-4 w-4 mr-2" />
                        Stock Reports
                    </TabsTrigger>

                    {/* Ledgers Section */}
                    <TabsTrigger 
                        value="ledgers-section"
                        className={blueTabClass}
                    >
                        <BookOpen className="h-4 w-4 mr-2" />
                        Ledgers
                    </TabsTrigger>

                    {/* Profit/Loss Section */}
                    <TabsTrigger 
                        value="profit-loss-section"
                        className={blueTabClass}
                    >
                        <TrendingUp className="h-4 w-4 mr-2" />
                        Profit & Loss
                    </TabsTrigger>
                </TabsList>

                {/* ==================== STOCK SECTION ==================== */}
                <TabsContent value="stock-section" className="space-y-2 mt-2">
                    <div className="grid grid-cols-1 gap-4">
                        {/* Stock Sub-tabs */}
                        <Tabs defaultValue="stock-report" className="w-full">
                            <TabsList className="grid w-full grid-cols-3 gap-1 bg-gray-100">
                                <TabsTrigger value="stock-report" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                                    <Package className="h-4 w-4 mr-2" />
                                    Stock Report
                                </TabsTrigger>
                                <TabsTrigger value="closing-stock" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                                    <Package className="h-4 w-4 mr-2" />
                                    Closing Stock
                                </TabsTrigger>
                                <TabsTrigger value="closing-stock-datewise" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                                    <Calendar className="h-4 w-4 mr-2" />
                                    Closing Stock (Date Wise)
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="stock-report" className="mt-2">
                                <StockReport />
                            </TabsContent>

                            <TabsContent value="closing-stock" className="mt-2">
                                <ItemClosingStock />
                            </TabsContent>

                            <TabsContent value="closing-stock-datewise" className="mt-2">
                                <ItemClosingStockDateWise />
                            </TabsContent>
                        </Tabs>
                    </div>
                </TabsContent>

                {/* ==================== LEDGERS SECTION ==================== */}
                <TabsContent value="ledgers-section" className="space-y-2 mt-2">
                    <div className="grid grid-cols-1 gap-4">
                        {/* Ledgers Sub-tabs */}
                        <Tabs defaultValue="customer-ledger" className="w-full">
                            <TabsList className="grid w-full grid-cols-3 gap-1 bg-gray-100">
                                <TabsTrigger value="customer-ledger" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                                    <Users className="h-4 w-4 mr-2" />
                                    Customer Ledger
                                </TabsTrigger>
                                <TabsTrigger value="vendor-ledger" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                                    <Users className="h-4 w-4 mr-2" />
                                    Vendor Ledger
                                </TabsTrigger>
                                <TabsTrigger value="customer-balance" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                                    <DollarSign className="h-4 w-4 mr-2" />
                                    Customers Balance
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="customer-ledger" className="mt-4">
                                <CustomerLedger />
                            </TabsContent>

                            <TabsContent value="vendor-ledger" className="mt-4">
                                <VendorLedger />
                            </TabsContent>

                            <TabsContent value="customer-balance" className="mt-4">
                                <AllCustomersLedger />
                            </TabsContent>
                        </Tabs>
                    </div>
                </TabsContent>

                {/* ==================== PROFIT & LOSS SECTION ==================== */}
                <TabsContent value="profit-loss-section" className="space-y-2 mt-2">
                    <div className="grid grid-cols-1 gap-4">
                        {/* Profit/Loss Sub-tabs */}
                        <Tabs defaultValue="pl-report" className="w-full">
                            <TabsList className="grid w-full grid-cols-2 gap-1 bg-gray-100">
                                <TabsTrigger value="pl-report" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                                    <LineChartIcon className="h-4 w-4 mr-2" />
                                    P/L Report
                                </TabsTrigger>
                                <TabsTrigger value="item-pl" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                                    <PieChartIcon className="h-4 w-4 mr-2" />
                                    Item P&L
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="pl-report" className="mt-4">
                                <PLReport />
                            </TabsContent>

                            <TabsContent value="item-pl" className="mt-4">
                                <ItemProfitLossReport />
                            </TabsContent>
                        </Tabs>
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default ReportsModule;