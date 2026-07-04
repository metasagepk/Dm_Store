/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect, useRef } from "react";
import { printReceipt } from "./../common/PrintReceipt";
import { updateStockAfterSale } from "../../core/services/api/updateStock";
import Toast from "./../common/Toast"; 
import { createSalesInvoice } from "../../api/salesInvoiceApi";
import { getCustomers } from "../../api/customerApi";

// Import icons individually to avoid issues
import { User, ChevronDown, CreditCard, TrendingUp, ShoppingCart, Banknote, Printer, Trash2, Calendar } from "lucide-react";

const OrderSummary = ({ 
  scannedBarcode, 
  onBarcodeProcessed, 
  products = [],
  onRefreshProducts,
  selectedCustomer: propSelectedCustomer,
  onCustomerSelect 
}) => {
  // State management
  const [cartItems, setCartItems] = useState([]);
  const [discountPercentage, setDiscountPercentage] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [isProcessing, setIsProcessing] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const [remarks, setRemarks] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(() => {
    // Set default to current date in YYYY-MM-DD format
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  // Customer dropdown states
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false);
  const [localSelectedCustomer, setLocalSelectedCustomer] = useState(propSelectedCustomer || null);
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const customerDropdownRef = useRef(null);
  const datePickerRef = useRef(null);
  
  const scrollContainerRef = useRef(null);
  const quantityInputRefs = useRef({});
  const discountInputRef = useRef(null);

  // Flag to prevent double addition
  const isProcessingPendingProduct = useRef(false);

  // Show toast function
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
  };

  // Hide toast function
  const hideToast = () => {
    setToast({ show: false, message: '', type: 'success' });
  };

  // Close date picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target)) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Load customers from API
  const loadCustomers = async (isInitialLoad = false) => {
    setLoadingCustomers(true);
    try {
      const response = await getCustomers();
      const customersData = response?.data || response || [];
      setCustomers(customersData);
      
      if (isInitialLoad && customersData.length > 0 && !propSelectedCustomer && !localSelectedCustomer) {
        const firstCustomer = customersData[0];
        const defaultCustomer = {
          id: firstCustomer.customer_id,
          name: firstCustomer.customer_name,
          phone: firstCustomer.phone,
          email: firstCustomer.email,
          address: firstCustomer.address,
          city: firstCustomer.city,
          type: firstCustomer.customer_type || 'debit',
          icon: firstCustomer.customer_type === 'credit' ? 'TrendingUp' : 'CreditCard'
        };
        
        setLocalSelectedCustomer(defaultCustomer);
        if (onCustomerSelect) onCustomerSelect(defaultCustomer);
      }
    } catch (error) {
      console.error("Error loading customers:", error);
    } finally {
      setLoadingCustomers(false);
    }
  };

  // Check for pending product with custom quantity from sessionStorage
  useEffect(() => {
    const checkForPendingProduct = () => {
      // Prevent multiple simultaneous additions
      if (isProcessingPendingProduct.current) return;
      
      const pendingProductJson = sessionStorage.getItem('pendingProduct');
      if (pendingProductJson) {
        const pendingProduct = JSON.parse(pendingProductJson);
        if (pendingProduct && pendingProduct.customQuantity) {
          console.log("Found pending product with quantity:", pendingProduct.customQuantity);
          isProcessingPendingProduct.current = true;
          
          // Add to cart with custom quantity
          const productToAdd = {
            id: pendingProduct.id,
            barcode: pendingProduct.barcode,
            title: pendingProduct.title,
            price: pendingProduct.price,
            uom: pendingProduct.uom_name || "Pieces",
            quantity: pendingProduct.quantity
          };
          addToCart(productToAdd, pendingProduct.customQuantity);
          
          // Remove from sessionStorage
          sessionStorage.removeItem('pendingProduct');
          
          // Reset flag after a short delay
          setTimeout(() => {
            isProcessingPendingProduct.current = false;
          }, 500);
        }
      }
    };
    
    // Run immediately
    checkForPendingProduct();
    
    // Set up an interval to check (but with longer interval)
    const interval = setInterval(checkForPendingProduct, 300);
    return () => clearInterval(interval);
  }, []);

  // Load customers on mount
  useEffect(() => {
    loadCustomers(true);
  }, []);

  // Update local state when prop changes
  useEffect(() => {
    if (propSelectedCustomer) {
      setLocalSelectedCustomer(propSelectedCustomer);
    }
  }, [propSelectedCustomer]);

  // Load customers when dropdown opens
  // Filter customers based on search term
useEffect(() => {
  if (customerSearchTerm.trim() === "") {
    setFilteredCustomers(customers);
  } else {
    const filtered = customers.filter(customer =>
      customer.customer_name.toLowerCase().includes(customerSearchTerm.toLowerCase())
    );
    setFilteredCustomers(filtered);
  }
}, [customerSearchTerm, customers]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (customerDropdownRef.current && !customerDropdownRef.current.contains(event.target)) {
        setIsCustomerDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Create product lookup database
  const productDatabase = React.useMemo(() => {
    const db = {};
    products.forEach(product => {
      const barcode = product.bar_code || product.barcode;
      if (barcode) {
        db[barcode] = {
          id: product.product_id || product.id,
          barcode: barcode,
          title: product.product_name || product.title,
          uom: product.uom_name || "Pieces",
          desc: product.description || product.desc || "",
          price: parseFloat(product.price) || 0,
          image: product.image_url || product.image || "/img_category.webp",
          quantity: parseFloat(product.quantity) || 0
        };
      }
    });
    return db;
  }, [products]);

  // Auto-scroll to bottom when new items are added
  useEffect(() => {
    if (scrollContainerRef.current && cartItems.length > 0) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [cartItems.length]);

  // Update input values when cartItems change
  useEffect(() => {
    cartItems.forEach(item => {
      if (quantityInputRefs.current[item.barcode]) {
        quantityInputRefs.current[item.barcode].value = item.quantity;
      }
    });
  }, [cartItems]);

  // Handle barcode scanning - only for direct barcode scans (not from modal)
  useEffect(() => {
    if (scannedBarcode) {
      // Check if this barcode is already being processed as a pending product
      const pendingProductJson = sessionStorage.getItem('pendingProduct');
      if (pendingProductJson) {
        const pendingProduct = JSON.parse(pendingProductJson);
        if (pendingProduct && pendingProduct.barcode === scannedBarcode) {
          // This barcode is already being handled by the pending product flow
          console.log("Skipping barcode scan - already handled by pending product");
          onBarcodeProcessed();
          return;
        }
      }
      
      const foundProduct = productDatabase[scannedBarcode];
      
      if (foundProduct) {
        // Direct barcode scan (not from modal) - add with quantity 1
        addToCart(foundProduct, 1);
      } else {
        showToast(`Product with barcode ${scannedBarcode} not found!`, 'error');
      }
      onBarcodeProcessed();
    }
  }, [scannedBarcode]);

  // Handle customer selection
  const handleCustomerSelect = (customer) => {
    const selectedCustomerData = {
      id: customer.customer_id,
      name: customer.customer_name,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      city: customer.city,
      type: customer.customer_type || 'debit',
      icon: customer.customer_type === 'credit' ? 'TrendingUp' : 'CreditCard'
    };
    
    setLocalSelectedCustomer(selectedCustomerData);
    if (onCustomerSelect) onCustomerSelect(selectedCustomerData);
    setIsCustomerDropdownOpen(false);
  };

  // Get selected customer details for display
  const selectedCustomerDetails = localSelectedCustomer ? {
    id: localSelectedCustomer.id,
    name: localSelectedCustomer.name,
    phone: localSelectedCustomer.phone,
    type: localSelectedCustomer.type
  } : null;

  // Check stock availability
  const checkStockAvailability = (product, requestedQuantity) => {
    const productInDB = productDatabase[product.barcode] || product;
    
    if (!productInDB) {
      return { available: false, currentStock: 0 };
    }

    const currentStock = productInDB.quantity || 0;
    return {
      available: currentStock >= requestedQuantity,
      currentStock: currentStock
    };
  };

  // Add to cart with custom quantity support
  const addToCart = (product, customQuantity = 1) => {
    console.log("Adding to cart:", product.title, "Quantity:", customQuantity);
    
    const existingItem = cartItems.find((item) => item.barcode === product.barcode);
    const requestedQuantity = existingItem ? existingItem.quantity + customQuantity : customQuantity;

    const stockCheck = checkStockAvailability(product, requestedQuantity);
    
    if (!stockCheck.available) {
      showToast(`Only ${stockCheck.currentStock} ${product.title} available in stock!`, 'warning');
      return;
    }

    setCartItems((prev) => {
      const existingItem = prev.find((item) => item.barcode === product.barcode);
      
      if (existingItem) {
        return prev.map((item) =>
          item.barcode === product.barcode
            ? { ...item, quantity: item.quantity + customQuantity }
            : item
        );
      } else {
        return [...prev, { 
          ...product, 
          id: product.id,
          barcode: product.barcode, 
          quantity: customQuantity, 
          selected: false 
        }];
      }
    });
    
    showToast(`${customQuantity} x ${product.title} added to cart!`, 'success');
  };

  // Toggle selection of individual cart item
  const handleSelect = (barcode) => {
    setCartItems((prev) =>
      prev.map((item) => 
        item.barcode === barcode 
          ? { ...item, selected: !item.selected } 
          : item
      )
    );
  };

  // Toggle select all items in cart
  const handleSelectAll = () => {
    const allSelected = cartItems.length > 0 && cartItems.every((item) => item.selected);
    setCartItems((prev) =>
      prev.map((item) => ({ ...item, selected: !allSelected }))
    );
  };

  // Delete selected items from cart
  const handleDelete = () => {
    setCartItems((prev) => prev.filter((item) => !item.selected));
    showToast('Selected items removed from cart', 'info');
  };

  // Handle quantity change with buttons
  const handleQuantityChange = (barcode, delta) => {
    const item = cartItems.find(i => i.barcode === barcode);
    if (!item) return;
    const newQuantity = item.quantity + delta;
    
    if (newQuantity < 1) return;
    
    if (delta > 0) {
      const stockCheck = checkStockAvailability(item, newQuantity);
      if (!stockCheck.available) {
        showToast(`Only ${stockCheck.currentStock} ${item.title} available in stock!`, 'warning');
        return;
      }
    }
    
    setCartItems((prev) =>
      prev.map((item) =>
        item.barcode === barcode
          ? { ...item, quantity: newQuantity }
          : item
      )
    );
  };

  // Handle manual quantity change
  const handleManualQuantityChange = (barcode, e) => {
    const item = cartItems.find(i => i.barcode === barcode);
    if (!item) return;
    
    let newQuantity = parseFloat(e.target.value);
    
    if (e.target.value === "") {
      return;
    }
    
    if (isNaN(newQuantity) || newQuantity < 1) {
      newQuantity = 1;
    }
    
    const stockCheck = checkStockAvailability(item, newQuantity);
    if (!stockCheck.available) {
      showToast(`Only ${stockCheck.currentStock} ${item.title} available in stock!`, 'warning');
      if (quantityInputRefs.current[barcode]) {
        quantityInputRefs.current[barcode].value = item.quantity;
      }
      return;
    }
    
    setCartItems((prev) =>
      prev.map((item) =>
        item.barcode === barcode
          ? { ...item, quantity: newQuantity }
          : item
      )
    );
  };

  const handleQuantityFocus = (barcode, e) => {
    e.target.value = "";
  };

  const handleQuantityBlur = (barcode, e) => {
    const item = cartItems.find(i => i.barcode === barcode);
    if (!item) return;
    if (e.target.value === "") {
      e.target.value = item.quantity;
    }
  };

  // Handle discount change
  const handleDiscountChange = (e) => {
    const value = e.target.value;
    if (value === "" || /^[0-9]*\.?[0-9]*$/.test(value)) {
      setDiscountPercentage(value);
    }
  };

  const handleDiscountFocus = (e) => {
    e.target.value = "";
    setDiscountPercentage("");
  };

  const handleDiscountBlur = () => {
    if (discountPercentage === "" || discountPercentage === "0") {
      setDiscountPercentage("0");
    }
  };

  const handlePaymentMethodChange = (method) => {
    setPaymentMethod(method);
  };

  // Handle remarks change
  const handleRemarksChange = (e) => {
    setRemarks(e.target.value);
  };

  // Handle invoice date change
  const handleInvoiceDateChange = (e) => {
    setInvoiceDate(e.target.value);
    setShowDatePicker(false);
  };

  // Calculations
  const subtotal = cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  const parsedDiscount = discountPercentage === "" ? 0 : parseFloat(discountPercentage) || 0;
  const discountAmount = (subtotal * parsedDiscount) / 100;
  const taxPercentage = 0;
  const taxAmount = 0;
  const totalAmount = subtotal - discountAmount;
  const isAnySelected = cartItems.some((item) => item.selected);
  const isAllSelected = cartItems.length > 0 && cartItems.every((item) => item.selected);

  const generateInvoiceNo = () => {
    return `INV-${Date.now().toString().slice(-8)}`;
  };

  const generateFbrInvoiceNo = () => {
    return `FBR-${Math.floor(Math.random() * 1000000000).toString().padStart(9, '0')}`;
  };

  const validateFinalStock = () => {
    for (const item of cartItems) {
      const productInInventory = productDatabase[item.barcode];
      
      if (!productInInventory) {
        showToast(`Product ${item.title} not found in inventory!`, 'error');
        return false;
      }
      
      if (productInInventory.quantity < item.quantity) {
        showToast(`Only ${productInInventory.quantity} ${item.title} available! You have ${item.quantity} in cart.`, 'warning');
        return false;
      }
    }
    return true;
  };

  const handlePrint = async () => {
    if (isProcessing) return;
    
    if (cartItems.length === 0) {
      showToast("Cart is empty!", 'warning');
      return;
    }

    setIsProcessing(true);

    try {
      if (!validateFinalStock()) {
        setIsProcessing(false);
        return;
      }

      const selectedBranchId = sessionStorage.getItem("selectedBranchId");
      const companyId = sessionStorage.getItem("companyId");

      const itemsForApi = cartItems.map(item => ({
        item_id: parseInt(item.id),
        quantity: parseFloat(item.quantity),
        unit_price: parseFloat(item.price),
        discount_percentage: parseFloat(parsedDiscount),
        discount_amount: (item.price * item.quantity * parsedDiscount) / 100,
        tax: parseFloat(taxPercentage),
        extra_discount: 0,
        commission_percentge: 0,
        commission_amount: 0
      }));

      const customerIdValue = localSelectedCustomer?.id && localSelectedCustomer.id !== 'walkin' 
        ? parseInt(localSelectedCustomer.id) 
        : 0;

      if (customerIdValue === 0) {
        showToast("Please select a customer!", 'warning');
        setIsProcessing(false);
        return;
      }

      if (itemsForApi.length === 0) {
        showToast("No items in cart!", 'warning');
        setIsProcessing(false);
        return;
      }

      // Convert selected date to proper format for API
      const selectedDate = new Date(invoiceDate);
      const formattedDateForApi = selectedDate.toISOString();

      const receiptData = {
        cartItems: cartItems.map(item => ({
          ...item,
          price: item.price,
          id: item.id || item.barcode
        })),
        subtotal,
        discountPercentage: parsedDiscount,
        discountAmount,
        tax: taxAmount,
        totalAmount,
        paymentMethod,
        payback: 0,
        remarks: remarks,
        invoiceNo: generateInvoiceNo(),
        fbrInvoiceNo: generateFbrInvoiceNo(),
        shopName: "Smart Shop",
        shopAddress: "Abc Street, City, Country",
        shopPhone: "+92-308-4416769",
        currency: "Rs",
        customerName: localSelectedCustomer?.name || 'Walk In Customer',
        invoiceDate: invoiceDate // Add date to receipt data for printing
      };

      const stockUpdateResult = await updateStockAfterSale(receiptData, products);
      
      if (stockUpdateResult.success) {
        try {
          const companyIdValue = companyId ? parseInt(companyId) : null;
          const branchIdValue = selectedBranchId ? parseInt(selectedBranchId) : null;
          const description = remarks || `POS Sale - ${paymentMethod} payment`;
          
          // Pass the selected date to createSalesInvoice
          await createSalesInvoice(
            customerIdValue,
            selectedDate, // Use selected date instead of new Date()
            description,
            totalAmount,
            0,
            companyIdValue,
            branchIdValue,
            itemsForApi,
            paymentMethod,
            0,
            0,
            'POS'
          );
          
          printReceipt(receiptData);
          setCartItems([]);
          setDiscountPercentage("0");
          setRemarks("");
          
          showToast(`Sale completed successfully! Invoice: ${receiptData.invoiceNo}`, 'success');
          
          if (onRefreshProducts) {
            setTimeout(() => onRefreshProducts(), 500);
          }
        } catch (invoiceError) {
          console.error('Failed to save invoice:', invoiceError);
          showToast('Sale completed but invoice was not saved: ' + (invoiceError.message || 'Unknown error'), 'warning');
        }
      } else {
        const failedItems = stockUpdateResult.failed || [];
        if (failedItems.length > 0) {
          const errorMsg = failedItems.map(f => `${f.product}: ${f.reason}`).join('\n');
          showToast(`Stock update failed:\n${errorMsg}`, 'error');
        } else {
          showToast(stockUpdateResult.message || "Failed to update stock", 'error');
        }
      }
    } catch (error) {
      console.error('Error processing sale:', error);
      showToast("An error occurred while processing the sale: " + (error.message || 'Unknown error'), 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  // Helper function to render icon
  const renderIcon = (IconComponent, size, className) => {
    if (!IconComponent) return null;
    try {
      return React.createElement(IconComponent, { size, className });
    } catch (e) {
      return null;
    }
  };

  // Format date for display
  const formatDateForDisplay = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: '2-digit'
    });
  };

  return (
    <div className="bg-white h-full flex flex-col overflow-hidden border border-gray-200">
      {/* Toast Notification */}
      {toast.show && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={hideToast}
        />
      )}

      {/* Header */}
      <div className="px-4 pt-3 pb-2 border-b border-gray-100 bg-white">
        <div className="flex justify-between items-center mb-2">
          <div className="flex items-center gap-2">
            {renderIcon(ShoppingCart, 20, "text-blue-900")}
            <h2 className="font-semibold text-base">
              Cart <span className="text-blue-900">({cartItems.length})</span>
            </h2>
          </div>
          
          {/* Invoice Date Picker */}
         <div className="relative" ref={datePickerRef}>
  <button
    onClick={() => setShowDatePicker(!showDatePicker)}
    className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded text-xs border border-gray-200 hover:bg-gray-100 transition-colors"
    type="button"
    disabled={isProcessing}
  >
    {renderIcon(Calendar, 12, "text-gray-500")}
    <span className="font-medium text-gray-600 text-xs">
      {formatDateForDisplay(invoiceDate)}
    </span>
  </button>
  
{/* Simple Date Picker */}
{showDatePicker && (
  <div className="absolute top-full right-0 mt-1 bg-white border rounded shadow p-2 z-50">
    <input
      type="date"
      value={invoiceDate}
      onChange={handleInvoiceDateChange}
      className="border rounded px-2 py-1 text-sm"
    />
  </div>
)}
</div>
          {/* Customer Dropdown */}
          <div className="relative" ref={customerDropdownRef}>
            <button
              onClick={() => setIsCustomerDropdownOpen(!isCustomerDropdownOpen)}
              className="flex items-center gap-1.5 bg-gray-50 px-3 py-1.5 rounded-full text-sm border border-gray-200 hover:bg-gray-100 transition-colors"
              type="button"
            >
              {selectedCustomerDetails ? (
                <>
                  {renderIcon(User, 14, "text-gray-600")}
                  <span className="font-medium text-gray-700 max-w-[120px] truncate text-sm">
                    {selectedCustomerDetails.name}
                  </span>
                </>
              ) : (
                <>
                  {renderIcon(User, 14, "text-gray-500")}
                  <span className="text-gray-600 text-sm">Customer</span>
                </>
              )}
              {renderIcon(ChevronDown, 14, "text-gray-400")}
            </button>
            
            {/* Dropdown Menu */}
           {/* Dropdown Menu */}
{isCustomerDropdownOpen && (
  <div className="absolute top-full right-0 mt-1 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
    {/* Search Input */}
    <div className="px-2 py-1.5 border-b border-gray-100">
      <div className="relative">
        <input
          type="text"
          placeholder="Search customers..."
          value={customerSearchTerm}
          onChange={(e) => setCustomerSearchTerm(e.target.value)}
          className="w-full px-2 py-1 text-sm border border-gray-200 rounded-md focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
          autoFocus
        />
        {customerSearchTerm && (
          <button
            onClick={() => setCustomerSearchTerm('')}
            className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            type="button"
          >
            ✕
          </button>
        )}
      </div>
    </div>
    
    <div className="max-h-60 overflow-y-auto">
      <div className="px-3 py-1.5 text-xs font-semibold text-gray-500 border-b border-gray-100">
        SELECT CUSTOMER
      </div>
      
      {loadingCustomers ? (
        <div className="px-3 py-2 text-sm text-gray-500 text-center">Loading...</div>
      ) : (
        <>
          {filteredCustomers.length > 0 ? (
            filteredCustomers.map((customer) => (
              <button
                key={customer.customer_id}
                onClick={() => handleCustomerSelect(customer)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 transition-colors ${
                  localSelectedCustomer?.id === customer.customer_id ? 'bg-blue-50' : ''
                }`}
                type="button"
              >
                {customer.customer_type === 'credit' ? (
                  renderIcon(TrendingUp, 12, localSelectedCustomer?.id === customer.customer_id ? 'text-blue-900' : 'text-gray-500')
                ) : (
                  renderIcon(CreditCard, 12, localSelectedCustomer?.id === customer.customer_id ? 'text-blue-900' : 'text-gray-500')
                )}
                <div className="flex-1 text-left">
                  <div className={`font-medium text-sm ${localSelectedCustomer?.id === customer.customer_id ? 'text-blue-900' : 'text-gray-700'}`}>
                    {customer.customer_name}
                  </div>
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  customer.customer_type === 'credit' 
                    ? 'bg-orange-100 text-orange-700' 
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {customer.customer_type === 'credit' ? 'Credit' : 'Debit'}
                </span>
              </button>
            ))
          ) : (
            <div className="px-3 py-2 text-sm text-gray-500 text-center">
              {customerSearchTerm ? 'No matching customers found' : 'No customers found'}
            </div>
          )}
        </>
      )}
    </div>
  </div>
)}
          </div>
        </div>
        
        {/* Select All Row */}
        {cartItems.length > 0 && (
          <div className="flex items-center gap-2 mt-1">
            <input
              type="checkbox"
              checked={isAllSelected}
              onChange={handleSelectAll}
              disabled={isProcessing}
              className="w-4 h-4 accent-blue-900 cursor-pointer rounded"
            />
            <span className="text-sm text-gray-600">Select All</span>
            {isAnySelected && (
              <button
                onClick={handleDelete}
                disabled={isProcessing}
                className="ml-auto flex items-center gap-1.5 px-3 py-1 text-blue-900 rounded-md text-sm font-medium transition-colors border border-blue-200"
              >
                {renderIcon(Trash2, 14, "")}
                Delete
              </button>
            )}
          </div>
        )}
      </div>

      {/* Cart Items */}
      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto min-h-0 bg-gray-50"
      >
        {cartItems.length === 0 ? (
          <div className="text-center text-gray-400 py-12 flex flex-col items-center gap-2">
            {renderIcon(ShoppingCart, 48, "text-gray-300")}
            <p className="text-sm">Empty Cart</p>
            <p className="text-xs text-gray-400">Scan or search products to add</p>
          </div>
        ) : (
          <div className="space-y-2 p-2">
            {cartItems.map((item) => (
              <div key={item.barcode} className="bg-white p-3 shadow-sm border border-gray-100 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={item.selected}
                  onChange={() => handleSelect(item.barcode)}
                  disabled={isProcessing}
                  className="w-4 h-4 accent-blue-900 cursor-pointer flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <p className="font-medium text-sm truncate">{item.title}</p>
                      <span className="text-xs text-gray-400">({item.uom})</span>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => handleQuantityChange(item.barcode, -1)}
                        disabled={isProcessing}
                        className="w-6 h-6 bg-red-500 rounded-full flex text-white items-center justify-center text-sm flex-shrink-0 disabled:opacity-50 transition-colors"
                      >
                        -
                      </button>
                      <input
                        ref={(el) => quantityInputRefs.current[item.barcode] = el}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        defaultValue={item.quantity}
                        onFocus={(e) => handleQuantityFocus(item.barcode, e)}
                        onChange={(e) => handleManualQuantityChange(item.barcode, e)}
                        onBlur={(e) => handleQuantityBlur(item.barcode, e)}
                        disabled={isProcessing}
                        className="w-10 text-center text-sm border border-gray-200 rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-300"
                      />
                      <button
                        onClick={() => handleQuantityChange(item.barcode, 1)}
                        disabled={isProcessing}
                        className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-sm flex-shrink-0 disabled:opacity-50 transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-bold text-blue-900 text-sm">
                    Rs {(item.price * item.quantity).toFixed(2)}  
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Checkout Section */}
      {cartItems.length > 0 && (
        <div className="border-t border-gray-200 bg-white px-4 py-2 space-y-2">
          {/* Summary */}
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Subtotal</span>
              <span className="font-semibold">Rs {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">Discount</span>
              <div className="flex items-center gap-1">
                <div className="flex items-center gap-0.5">
                  <input
                    ref={discountInputRef}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={discountPercentage}
                    onChange={handleDiscountChange}
                    onFocus={handleDiscountFocus}
                    onBlur={handleDiscountBlur}
                    disabled={isProcessing}
                    className="w-12 px-1 py-0.5 border border-gray-300 rounded text-center text-sm focus:outline-none focus:ring-1 focus:ring-blue-300"
                    placeholder="0"
                  />
                  <span className="text-gray-600 text-sm">%</span>
                </div>
                <span className="text-blue-900 text-sm font-semibold">
                  -Rs {discountAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
            
            <div className="border-t border-gray-200 pt-1 mt-1">
              <div className="flex justify-between font-semibold text-base">
                <span>Total</span>
                <span className="text-blue-900">Rs {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          {/* Remarks Field */}
          <div className="pt-1">
            <label className="text-sm text-gray-600 font-medium">Remarks</label>
            <textarea
              value={remarks}
              onChange={handleRemarksChange}
              disabled={isProcessing}
              placeholder="Add remarks (optional)..."
              rows="2"
              className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-300 focus:border-blue-300 resize-none"
            />
          </div>

          {/* Payment Methods */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-sm text-gray-600">Payment</span>
            <div className="flex gap-2">
              <button
                onClick={() => handlePaymentMethodChange("cash")}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium transition-all ${
                  paymentMethod === "cash"
                    ? "bg-blue-900 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
                disabled={isProcessing}
              >
                {renderIcon(Banknote, 14, "")}
                Cash
              </button>
              <button
                onClick={() => handlePaymentMethodChange("credit")}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium transition-all ${
                  paymentMethod === "credit"
                    ? "bg-blue-900 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
                disabled={isProcessing}
              >
                {renderIcon(CreditCard, 14, "")}
                Credit
              </button>
            </div>
          </div>

          {/* Print Button */}
          <button 
            onClick={handlePrint}
            disabled={isProcessing || cartItems.length === 0}
            className={`w-full bg-blue-900 text-white py-2 rounded-lg font-medium text-sm transition-all flex items-center justify-center gap-2 mt-1 ${
              isProcessing || cartItems.length === 0 ? "opacity-50 cursor-not-allowed" : "hover:bg-blue-800"
            }`}
          >
            {renderIcon(Printer, 16, "")}
            {isProcessing ? "Processing..." : "Print Receipt"}
          </button>
        </div>
      )}
    </div>
  );
};

export default OrderSummary;