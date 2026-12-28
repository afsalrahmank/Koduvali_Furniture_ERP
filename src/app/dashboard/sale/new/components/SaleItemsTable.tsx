"use client";

import React, { useState, useRef, useEffect, useMemo, useReducer } from "react";
import { SaleItem, Unit } from "../types/saleTypes";
import {
  recalculateItem,
  calculateDiscountPercent,
  calculateDiscountAmount,
} from "../utils/calculations";
import { fetchProducts, ProductApiResponse } from "../services/productApi";
import { searchBarcodes, BarcodeSearchResult } from "../services/barcodeApi";
import { useSettingsContext } from "@/app/dashboard/settings/context/SettingsContext";
import { CustomDateInput } from "@/components/CustomDateInput";

interface SaleItemsTableProps {
  items: SaleItem[];
  onItemsChange: (items: SaleItem[]) => void;
  onItemChange: (
    rowIndex: number,
    field: keyof SaleItem,
    value: string | number | Unit
  ) => void;
  isTaxInclusive: boolean;
  saleType?: string;
  disabled?: boolean;
}

// Helper function to get available stock from the last item in product's stocks array
const calculateAvailableStock = (product: ProductApiResponse): number => {
  if (!product.stocks || product.stocks.length === 0) {
    return 0;
  }
  // Get the last item in the stocks array
  const lastStock = product.stocks[product.stocks.length - 1];
  return parseFloat(lastStock.availableQuantity) || 0;
};

const buildEmptyRow = (sequenceNumber: number): SaleItem => ({
  productId: "",
  productCode: "",
  itemName: "",
  barcode: "",
  sequenceNumber,
  hsnCode: "",
  unit: "NOS",
  quantity: 0,
  freeQuantity: 0,
  minQuantity: 0,
  rate: 0,
  pRate: 0,
  discountAmount: 0,
  discountPercent: 0,
  adjustment: 0,
  rateAfterDiscAdj: 0,
  taxPercent: 0,
  taxAmount: 0,
  estimatePercent: 0,
  estimateAmount: 0,
  purchaseCost: 0,
  billedCost: 0,
  mrp: 0,
  salePrice: 0,
  profitAmount: 0,
  purchaseAmount: 0,
  billedAmount: 0,
  saleAmount: 0,
  batch: "",
  manufactureDate: "",
  expiryDate: "",
  category: "general",
});

// All available column definitions
const allColumns = [
  { key: "itemName", label: "Item name *", required: true, width: 200 },
  { key: "itemCode", label: "Item code", required: false, width: 120 },
  { key: "barcode", label: "Barcode *", required: true, width: 150 },
  { key: "hsnCode", label: "HSN Code", required: false, width: 120 },
  { key: "quantity", label: "QTY *", required: true, width: 80 },
  { key: "unit", label: "Unit *", required: true, width: 100 },
  { key: "rate", label: "Rate *", required: true, width: 100 },
  { key: "sRate", label: "S.Rate *", required: true, width: 100 },
  { key: "mrp", label: "MRP *", required: true, width: 100 },
  {
    key: "estimateAmount",
    label: "Est. Amount",
    required: false,
    width: 120,
  },
  { key: "expiryDate", label: "Expiry date", required: false, width: 140 },
  {
    key: "manufactureDate",
    label: "Manufacture date",
    required: false,
    width: 160,
  },
  {
    key: "discountPercent",
    label: "Discount %",
    required: false,
    width: 120,
  },
  {
    key: "discountAmount",
    label: "Discount amount",
    required: false,
    width: 150,
  },
  { key: "adjustment", label: "Adjustment", required: false, width: 120 },
  { key: "taxPercent", label: "Tax % *", required: true, width: 90 },
  { key: "totalAmount", label: "Total Amount", required: false, width: 130 },
  { key: "action", label: "Action", required: false, width: 80 },
];

// Column key mappings: UI key → API key (for visibility lookup)
const forwardColumnKeyMapping: { [key: string]: string } = {
  sRate: "rateAfterDiscountAdjustment",
  taxPercent: "taxAmount",
  // Note: quantity maps directly (both UI and API use "quantity")
  // But handle "qty" from invoice-options UI if it exists in API
};

// Column key mappings: API key → UI key (for ordering)
const reverseColumnKeyMapping: { [key: string]: string } = {
  rateAfterDiscountAdjustment: "sRate",
  taxAmount: "taxPercent",
  // Handle both "quantity" and "qty" from API
  qty: "quantity",
};

export const SaleItemsTable: React.FC<SaleItemsTableProps> = ({
  items,
  onItemsChange,
  onItemChange,
  isTaxInclusive,
  saleType: _saleType,
  disabled = false,
}) => {
  // Suppress unused variable warning - saleType is part of the interface
  void _saleType;
  const { generalSettings, invoiceSettings } = useSettingsContext();
  const [searchQuery, setSearchQuery] = useState<{ [key: number]: string }>({});
  const [searchResults, setSearchResults] = useState<{
    [key: number]: ProductApiResponse[];
  }>({});
  const [showDropdown, setShowDropdown] = useState<{ [key: number]: boolean }>(
    {}
  );
  const [isSearching, setIsSearching] = useState<{ [key: number]: boolean }>(
    {}
  );
  const [unitDropdownOpen, setUnitDropdownOpen] = useState<{
    [key: number]: boolean;
  }>({});
  const [taxDropdownOpen, setTaxDropdownOpen] = useState<{
    [key: number]: boolean;
  }>({});
  const [quantityInputValue, setQuantityInputValue] = useState<{
    [key: number]: string;
  }>({});
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    type: "success" | "error";
  }>({
    open: false,
    message: "",
    type: "error",
  });
  const dropdownRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});
  const unitDropdownRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});
  const taxDropdownRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

  // Barcode scanner state
  const [barcodeInput, setBarcodeInput] = useState("");
  const [isProcessingBarcode, setIsProcessingBarcode] = useState(false);
  // Barcode search dropdown state for the visible barcode input
  const [barcodeSearchResults, setBarcodeSearchResults] = useState<
    BarcodeSearchResult[]
  >([]);
  const [showBarcodeDropdown, setShowBarcodeDropdown] = useState(false);
  const [barcodeSearching, setBarcodeSearching] = useState(false);
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const barcodeContainerRef = useRef<HTMLDivElement>(null);
  const barcodeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const barcodeBufferRef = useRef<string>("");
  const lastKeyTimeRef = useRef<number>(0);
  const handleBarcodeScanRef = useRef<
    ((barcode: string) => Promise<void>) | null
  >(null);
  const refocusTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isUserTypingRef = useRef<boolean>(false);
  const userTypingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [, forceScrollRerender] = useReducer((value: number) => value + 1, 0);

  const focusBarcodeInput = React.useCallback(() => {
    const input = barcodeInputRef.current;
    if (!input) return;

    // Keep barcode input focused without shifting viewport position.
    try {
      input.focus({ preventScroll: true });
    } catch {
      input.focus();
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      Object.keys(dropdownRefs.current).forEach((key) => {
        const numKey = parseInt(key);
        if (
          dropdownRefs.current[numKey] &&
          !dropdownRefs.current[numKey]?.contains(event.target as Node)
        ) {
          setShowDropdown((prev) => ({ ...prev, [numKey]: false }));
        }
      });

      Object.keys(unitDropdownRefs.current).forEach((key) => {
        const numKey = parseInt(key);
        if (
          unitDropdownRefs.current[numKey] &&
          !unitDropdownRefs.current[numKey]?.contains(event.target as Node)
        ) {
          setUnitDropdownOpen((prev) => ({ ...prev, [numKey]: false }));
        }
      });

      Object.keys(taxDropdownRefs.current).forEach((key) => {
        const numKey = parseInt(key);
        if (
          taxDropdownRefs.current[numKey] &&
          !taxDropdownRefs.current[numKey]?.contains(event.target as Node)
        ) {
          setTaxDropdownOpen((prev) => ({ ...prev, [numKey]: false }));
        }
      });
    };

    const handleScroll = () => {
      // Trigger re-render to update dropdown positions
      forceScrollRerender();
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, []);

  // Initialize with one empty row if items is empty
  useEffect(() => {
    if (items.length === 0) {
      onItemsChange([buildEmptyRow(1)]);
    }
  }, [items.length, onItemsChange]);

  // Sync local quantity input values when items change (e.g., when product is selected)
  useEffect(() => {
    // Clear local input values that don't match the actual quantity
    setQuantityInputValue((prev) => {
      const updated = { ...prev };
      items.forEach((item, index) => {
        const currentInputValue = updated[index];
        if (currentInputValue !== undefined) {
          const parsedValue = parseFloat(currentInputValue);
          // If the input value doesn't match the actual quantity (and it's not an intermediate state like "1."),
          // clear it so it syncs with the actual value
          if (
            !isNaN(parsedValue) &&
            parsedValue !== item.quantity &&
            !currentInputValue.endsWith(".")
          ) {
            delete updated[index];
          }
        }
      });
      return updated;
    });
  }, [items]);

  // Auto-hide snackbar after a short delay
  useEffect(() => {
    if (!snackbar.open) return;
    const timer = setTimeout(
      () => setSnackbar((prev) => ({ ...prev, open: false })),
      3000
    );
    return () => clearTimeout(timer);
  }, [snackbar.open]);

  // Debounced product search
  useEffect(() => {
    const timers: { [key: number]: NodeJS.Timeout } = {};

    Object.keys(searchQuery).forEach((key) => {
      const rowIndex = parseInt(key);
      const query = searchQuery[rowIndex];

      if (query && query.length >= 2) {
        setIsSearching((prev) => ({ ...prev, [rowIndex]: true }));
        setShowDropdown((prev) => ({ ...prev, [rowIndex]: true }));

        timers[rowIndex] = setTimeout(async () => {
          try {
            const response = await fetchProducts(query);
            console.log("Search Results for query:", query);
            console.log("Number of results:", response.products.length);
            console.log("Products:", response.products);
            setSearchResults((prev) => ({
              ...prev,
              [rowIndex]: response.products,
            }));
            setShowDropdown((prev) => ({ ...prev, [rowIndex]: true }));
          } catch (error) {
            console.error("Error fetching products:", error);
            setSearchResults((prev) => ({ ...prev, [rowIndex]: [] }));
            setShowDropdown((prev) => ({ ...prev, [rowIndex]: true }));
          } finally {
            setIsSearching((prev) => ({ ...prev, [rowIndex]: false }));
          }
        }, 500); // 500ms debounce
      } else if (query === "") {
        setShowDropdown((prev) => ({ ...prev, [rowIndex]: false }));
        setIsSearching((prev) => ({ ...prev, [rowIndex]: false }));
      }
    });

    return () => {
      Object.values(timers).forEach((timer) => clearTimeout(timer));
    };
  }, [searchQuery]);

  const handleProductSelect = (
    rowIndex: number,
    product: ProductApiResponse
  ) => {
    // Calculate available stock
    const availableStock = calculateAvailableStock(product);

    // Check if stopSaleOnNegativeStock is enabled and stock is not available
    if (generalSettings?.stopSaleOnNegativeStock && availableStock <= 0) {
      setSnackbar({
        open: true,
        message: "Cannot add item: Stock is not available",
        type: "error",
      });
      return;
    }

    // Parse numeric values from API strings
    const purchasePrice = parseFloat(product.purchasePrice) || 0;
    const salePrice = parseFloat(product.salePrice) || 0;
    const mrpValue = parseFloat(product.mrp) || 0;
    const minQty = parseFloat(product.minQty) || 0;
    const gstRate = parseFloat(product.gstRate) || 0;

    const newItem: SaleItem = {
      productId: product.id,
      productCode: product.productCode,
      itemName: product.itemName,
      barcode: product.barcode || "",
      sequenceNumber: rowIndex + 1,
      hsnCode: "",
      unit: (product.unit?.unitSymbol ||
        product.unit?.unitCode ||
        "NOS") as Unit,
      quantity: 1,
      freeQuantity: 0,
      minQuantity: minQty,
      rate: salePrice,
      pRate: purchasePrice,
      sRate: salePrice,
      discountAmount: 0,
      discountPercent: 0,
      adjustment: 0,
      rateAfterDiscAdj: salePrice,
      taxPercent: gstRate,
      taxAmount: 0,
      estimatePercent: 0,
      estimateAmount: 0,
      purchaseCost: purchasePrice,
      billedCost: purchasePrice,
      mrp: mrpValue,
      salePrice: salePrice,
      profitAmount: 0,
      purchaseAmount: purchasePrice,
      billedAmount: purchasePrice,
      saleAmount: salePrice,
      batch: "",
      manufactureDate: "",
      expiryDate: "",
      category: product.category?.categoryName?.toLowerCase() || "general",
      availableStock: availableStock,
    };

    const recalculated = recalculateItem(newItem);
    const updatedItems = [...items];
    updatedItems[rowIndex] = recalculated;

    // Only add a new empty row if we're filling the last row
    if (rowIndex === updatedItems.length - 1) {
      updatedItems.push(buildEmptyRow(updatedItems.length + 1));
    }

    onItemsChange(updatedItems);

    // Clear search query and close dropdown
    setSearchQuery((prev) => {
      const newQuery = { ...prev };
      delete newQuery[rowIndex];
      return newQuery;
    });
    setShowDropdown((prev) => ({ ...prev, [rowIndex]: false }));
  };

  const handleCreateNewProduct = (rowIndex: number, itemName: string) => {
    if (!itemName.trim()) return;

    // Create a temporary product item for display only
    const tempId = `TEMP-${Date.now()}`;
    const newItem: SaleItem = {
      productId: tempId,
      productCode: tempId,
      itemName: itemName.trim(),
      barcode: "",
      sequenceNumber: rowIndex + 1,
      hsnCode: "",
      unit: "NOS",
      quantity: 1,
      freeQuantity: 0,
      minQuantity: 0,
      rate: 0,
      pRate: 0,
      sRate: 0,
      discountAmount: 0,
      discountPercent: 0,
      adjustment: 0,
      rateAfterDiscAdj: 0,
      taxPercent: 0,
      taxAmount: 0,
      estimatePercent: 0,
      estimateAmount: 0,
      purchaseCost: 0,
      billedCost: 0,
      mrp: 0,
      salePrice: 0,
      profitAmount: 0,
      purchaseAmount: 0,
      billedAmount: 0,
      saleAmount: 0,
      batch: "",
      manufactureDate: "",
      expiryDate: "",
      category: "general",
    };

    const recalculated = recalculateItem(newItem);
    const updatedItems = [...items];
    updatedItems[rowIndex] = recalculated;

    // Add a new empty row
    updatedItems.push(buildEmptyRow(updatedItems.length + 1));

    onItemsChange(updatedItems);

    // Clear search query and close dropdown
    setSearchQuery((prev) => {
      const newQuery = { ...prev };
      delete newQuery[rowIndex];
      return newQuery;
    });
    setShowDropdown((prev) => ({ ...prev, [rowIndex]: false }));
  };

  const handleFieldChange = (
    rowIndex: number,
    field: keyof SaleItem,
    value: string | number | Unit
  ) => {
    onItemChange(rowIndex, field, value);
  };

  const handleDeleteRow = (rowIndex: number) => {
    const updatedItems = items.filter((_, index) => index !== rowIndex);
    onItemsChange(updatedItems);
  };

  // Barcode scanner handler
  const handleBarcodeScan = React.useCallback(
    async (barcode: string) => {
      if (!barcode.trim() || disabled) return;

      setIsProcessingBarcode(true);
      try {
        // Use barcode search API only
        const brResults = await searchBarcodes(barcode.trim());
        const brMatch =
          brResults && brResults.length > 0
            ? brResults.find(
              (br) =>
                br.barcode &&
                br.barcode.trim().toLowerCase() ===
                barcode.trim().toLowerCase()
            )
            : undefined;
        const product = brMatch?.product ?? null;

        if (!product) {
          setSnackbar({
            open: true,
            message: "Product not found with this barcode",
            type: "error",
          });
          setBarcodeInput("");
          // Refocus for next scan
          setTimeout(() => {
            if (barcodeInputRef.current && !disabled) {
              focusBarcodeInput();
            }
          }, 100);
          return;
        }

        // Calculate available stock
        const availableStock = calculateAvailableStock(product);

        // Check if stopSaleOnNegativeStock is enabled and stock is not available
        if (generalSettings?.stopSaleOnNegativeStock && availableStock <= 0) {
          setSnackbar({
            open: true,
            message: "Cannot add item: Stock is not available",
            type: "error",
          });
          setBarcodeInput("");
          // Refocus for next scan
          setTimeout(() => {
            if (barcodeInputRef.current && !disabled) {
              focusBarcodeInput();
            }
          }, 100);
          return;
        }

        // Check if product already exists in the table
        const existingItemIndex = items.findIndex(
          (item) => item.productId === product.id && item.productId !== ""
        );

        if (existingItemIndex !== -1) {
          // Item exists - increment quantity
          const existingItem = items[existingItemIndex];
          const newQuantity = (existingItem.quantity || 0) + 1;

          // Validate quantity against available stock
          if (
            generalSettings?.stopSaleOnNegativeStock &&
            existingItem.availableStock !== undefined
          ) {
            if (newQuantity > existingItem.availableStock) {
              setSnackbar({
                open: true,
                message: `Quantity cannot exceed available stock (${existingItem.availableStock} units)`,
                type: "error",
              });
              setBarcodeInput("");
              // Refocus for next scan
              setTimeout(() => {
                if (barcodeInputRef.current && !disabled) {
                  focusBarcodeInput();
                }
              }, 100);
              return;
            }
          }

          const updatedItem = { ...existingItem, quantity: newQuantity };
          const recalculated = recalculateItem(updatedItem);
          const updatedItems = [...items];
          updatedItems[existingItemIndex] = recalculated;
          onItemsChange(updatedItems);

          setSnackbar({
            open: true,
            message: `Quantity increased for ${product.itemName}`,
            type: "success",
          });
        } else {
          // Item doesn't exist - add new row
          const purchasePrice = parseFloat(product.purchasePrice) || 0;
          const salePrice = parseFloat(product.salePrice) || 0;
          const mrpValue = parseFloat(product.mrp) || 0;
          const minQty = parseFloat(product.minQty) || 0;
          const gstRate = parseFloat(product.gstRate) || 0;

          const newItem: SaleItem = {
            productId: product.id,
            productCode: product.productCode,
            itemName: product.itemName,
            barcode: product.barcode || "",
            sequenceNumber: items.length + 1,
            hsnCode: "",
            unit: (product.unit?.unitSymbol ||
              product.unit?.unitCode ||
              "NOS") as Unit,
            quantity: 1,
            freeQuantity: 0,
            minQuantity: minQty,
            rate: salePrice,
            pRate: purchasePrice,
            sRate: salePrice,
            discountAmount: 0,
            discountPercent: 0,
            adjustment: 0,
            rateAfterDiscAdj: salePrice,
            taxPercent: gstRate,
            taxAmount: 0,
            estimatePercent: 0,
            estimateAmount: 0,
            purchaseCost: purchasePrice,
            billedCost: purchasePrice,
            mrp: mrpValue,
            salePrice: salePrice,
            profitAmount: 0,
            purchaseAmount: purchasePrice,
            billedAmount: purchasePrice,
            saleAmount: salePrice,
            batch: "",
            manufactureDate: "",
            expiryDate: "",
            category:
              product.category?.categoryName?.toLowerCase() || "general",
            availableStock: availableStock,
          };

          const recalculated = recalculateItem(newItem);

          // Find first empty row
          const firstEmptyIndex = items.findIndex(
            (item) => !item.itemName || item.itemName.trim() === ""
          );

          const updatedItems = [...items];
          if (firstEmptyIndex !== -1) {
            // Fill the first empty row and update its sequence number
            updatedItems[firstEmptyIndex] = {
              ...recalculated,
              sequenceNumber: firstEmptyIndex + 1,
            };
          } else {
            // No empty row found, add to end
            updatedItems.push({
              ...recalculated,
              sequenceNumber: updatedItems.length + 1,
            });
          }

          // Only add a new empty row if we filled the last row
          if (firstEmptyIndex === -1 || firstEmptyIndex === items.length - 1) {
            updatedItems.push(buildEmptyRow(updatedItems.length + 1));
          }

          onItemsChange(updatedItems);

          setSnackbar({
            open: true,
            message: `Added ${product.itemName} to cart`,
            type: "success",
          });
        }

        setBarcodeInput("");
        // Focus back on barcode input for next scan
        setTimeout(() => {
          if (barcodeInputRef.current && !disabled && !isProcessingBarcode) {
            focusBarcodeInput();
          }
        }, 100);
      } catch (error) {
        console.error("Error processing barcode:", error);
        setSnackbar({
          open: true,
          message: "Error processing barcode. Please try again.",
          type: "error",
        });
        setBarcodeInput("");
        // Refocus for next scan
        setTimeout(() => {
          if (barcodeInputRef.current && !disabled) {
            focusBarcodeInput();
          }
        }, 100);
      } finally {
        setIsProcessingBarcode(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [disabled, items, generalSettings, isProcessingBarcode, focusBarcodeInput]
  );

  // Handle barcode input with debouncing for scanner detection
  const handleBarcodeInputChange = (value: string) => {
    setBarcodeInput(value);

    // Clear existing timeout
    if (barcodeTimeoutRef.current) {
      clearTimeout(barcodeTimeoutRef.current);
    }

    // Barcode scanners typically send data very quickly and end with Enter
    // If input ends with Enter or is longer than typical manual input, process it
    if (value.includes("\n") || value.length > 8) {
      const barcode = value.replace(/\n/g, "").trim();
      if (barcode) {
        handleBarcodeScan(barcode);
      }
      return;
    }
  };

  // Handle Enter key in barcode input
  const handleBarcodeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && barcodeInput.trim()) {
      e.preventDefault();
      handleBarcodeScan(barcodeInput.trim());
    }
  };

  // Update ref with latest handleBarcodeScan function
  useEffect(() => {
    handleBarcodeScanRef.current = handleBarcodeScan;
  }, [handleBarcodeScan]);

  // Helper function to refocus the hidden barcode input
  const refocusBarcodeInput = React.useCallback(() => {
    if (disabled || isProcessingBarcode) return;

    // Clear any existing refocus timeout
    if (refocusTimeoutRef.current) {
      clearTimeout(refocusTimeoutRef.current);
    }

    // Refocus after a small delay to allow other interactions to complete
    refocusTimeoutRef.current = setTimeout(() => {
      if (
        barcodeInputRef.current &&
        document.activeElement !== barcodeInputRef.current
      ) {
        // Only refocus if no editable element is actively focused
        const activeElement = document.activeElement as HTMLElement;
        const isEditableActive =
          activeElement.tagName === "INPUT" ||
          activeElement.tagName === "TEXTAREA" ||
          activeElement.tagName === "SELECT" ||
          activeElement.isContentEditable;

        if (!isEditableActive || activeElement === barcodeInputRef.current) {
          focusBarcodeInput();
        }
      }
    }, 150);
  }, [disabled, isProcessingBarcode, focusBarcodeInput]);

  // Global barcode scanner detection with improved detection
  useEffect(() => {
    if (disabled) return;

    const currentBarcodeRef = barcodeInputRef.current; // Capture ref

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInputElement =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      // If user is typing in another input, mark as user typing
      if (isInputElement && target !== barcodeInputRef.current) {
        isUserTypingRef.current = true;
        // Clear user typing flag after a delay
        if (userTypingTimeoutRef.current) {
          clearTimeout(userTypingTimeoutRef.current);
        }
        userTypingTimeoutRef.current = setTimeout(() => {
          isUserTypingRef.current = false;
        }, 500);
        return;
      }

      const currentTime = Date.now();
      const timeSinceLastKey = currentTime - lastKeyTimeRef.current;

      // If Enter is pressed, process the barcode
      if (e.key === "Enter") {
        e.preventDefault();
        const barcode = barcodeBufferRef.current.trim();
        if (barcode.length >= 3 && handleBarcodeScanRef.current) {
          handleBarcodeScanRef.current(barcode);
          barcodeBufferRef.current = "";
        }
        return;
      }

      // If more than 150ms passed since last key, reset buffer (likely manual typing)
      // Barcode scanners typically send data within 50-100ms
      if (timeSinceLastKey > 150 && barcodeBufferRef.current.length > 0) {
        barcodeBufferRef.current = "";
      }

      // Add character to buffer if it's a printable character
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // If user was typing manually, don't process as barcode
        if (isUserTypingRef.current) {
          barcodeBufferRef.current = "";
          return;
        }

        barcodeBufferRef.current += e.key;
        lastKeyTimeRef.current = currentTime;

        // Clear existing timeout
        if (barcodeTimeoutRef.current) {
          clearTimeout(barcodeTimeoutRef.current);
        }

        // Set timeout to process barcode if no more input comes (barcode scanner finished)
        barcodeTimeoutRef.current = setTimeout(() => {
          const barcode = barcodeBufferRef.current.trim();
          if (barcode.length >= 3 && handleBarcodeScanRef.current) {
            handleBarcodeScanRef.current(barcode);
            barcodeBufferRef.current = "";
          }
        }, 150); // 150ms - barcode scanners are usually faster than this
      }
    };

    // Focus hidden input to capture barcode data
    if (currentBarcodeRef) {
      focusBarcodeInput();
      currentBarcodeRef.addEventListener("keydown", handleKeyDown);
    }

    // Also listen globally for keyboard events
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      if (currentBarcodeRef) {
        currentBarcodeRef.removeEventListener("keydown", handleKeyDown);
      }
      window.removeEventListener("keydown", handleKeyDown);
      if (barcodeTimeoutRef.current) {
        clearTimeout(barcodeTimeoutRef.current);
      }
      if (userTypingTimeoutRef.current) {
        clearTimeout(userTypingTimeoutRef.current);
      }
    };
  }, [disabled, focusBarcodeInput]);

  // Debounced search for the visible barcode input (when user types into barcodeInput)
  useEffect(() => {
    const q = barcodeInput?.trim();
    // hide dropdown when empty
    if (!q) {
      setBarcodeSearchResults([]);
      setShowBarcodeDropdown(false);
      return;
    }

    // small debounce
    const t = setTimeout(async () => {
      try {
        setBarcodeSearching(true);
        const results = await searchBarcodes(q);
        setBarcodeSearchResults(results || []);
        if (results && results.length === 1) {
          // If exactly one result, resolve to product selection similar to scanner
          const br = results[0];
          const product = br.product;
          if (product) {
            // If product exists in table, increment; else add new
            const existingItemIndex = items.findIndex(
              (item) => item.productId === product.id && item.productId !== ""
            );

            if (existingItemIndex !== -1) {
              const existingItem = items[existingItemIndex];
              const newQuantity = (existingItem.quantity || 0) + 1;
              if (
                generalSettings?.stopSaleOnNegativeStock &&
                existingItem.availableStock !== undefined &&
                newQuantity > existingItem.availableStock
              ) {
                setSnackbar({
                  open: true,
                  message: `Quantity cannot exceed available stock (${existingItem.availableStock} units)`,
                  type: "error",
                });
              } else {
                const updatedItem = { ...existingItem, quantity: newQuantity };
                const recalculated = recalculateItem(updatedItem);
                const updatedItems = [...items];
                updatedItems[existingItemIndex] = recalculated;
                onItemsChange(updatedItems);
                setSnackbar({
                  open: true,
                  message: `Quantity increased for ${product.itemName}`,
                  type: "success",
                });
              }
            } else {
              // add new
              const purchasePrice = parseFloat(product.purchasePrice) || 0;
              const salePrice = parseFloat(product.salePrice) || 0;
              const mrpValue = parseFloat(product.mrp) || 0;
              const minQty = parseFloat(product.minQty) || 0;
              const gstRate = parseFloat(product.gstRate) || 0;
              const availableStock = calculateAvailableStock(product);

              if (
                generalSettings?.stopSaleOnNegativeStock &&
                availableStock <= 0
              ) {
                setSnackbar({
                  open: true,
                  message: "Cannot add item: Stock is not available",
                  type: "error",
                });
              } else {
                const newItem: SaleItem = {
                  productId: product.id,
                  productCode: product.productCode,
                  itemName: product.itemName,
                  barcode: product.barcode || "",
                  sequenceNumber: items.length + 1,
                  hsnCode: "",
                  unit: (product.unit?.unitSymbol ||
                    product.unit?.unitCode ||
                    "NOS") as Unit,
                  quantity: 1,
                  freeQuantity: 0,
                  minQuantity: minQty,
                  rate: salePrice,
                  pRate: purchasePrice,
                  sRate: salePrice,
                  discountAmount: 0,
                  discountPercent: 0,
                  adjustment: 0,
                  rateAfterDiscAdj: salePrice,
                  taxPercent: gstRate,
                  taxAmount: 0,
                  estimatePercent: 0,
                  estimateAmount: 0,
                  purchaseCost: purchasePrice,
                  billedCost: purchasePrice,
                  mrp: mrpValue,
                  salePrice: salePrice,
                  profitAmount: 0,
                  purchaseAmount: purchasePrice,
                  billedAmount: purchasePrice,
                  saleAmount: salePrice,
                  batch: "",
                  manufactureDate: "",
                  expiryDate: "",
                  category:
                    product.category?.categoryName?.toLowerCase() || "general",
                  availableStock: availableStock,
                };

                const recalculated = recalculateItem(newItem);

                // Find first empty row
                const firstEmptyIndex = items.findIndex(
                  (item) => !item.itemName || item.itemName.trim() === ""
                );

                const updatedItems = [...items];
                if (firstEmptyIndex !== -1) {
                  // Fill the first empty row and update its sequence number
                  updatedItems[firstEmptyIndex] = {
                    ...recalculated,
                    sequenceNumber: firstEmptyIndex + 1,
                  };
                } else {
                  // No empty row found, add to end
                  updatedItems.push({
                    ...recalculated,
                    sequenceNumber: updatedItems.length + 1,
                  });
                }

                // Only add a new empty row if we filled the last row
                if (firstEmptyIndex === -1 || firstEmptyIndex === items.length - 1) {
                  updatedItems.push(buildEmptyRow(updatedItems.length + 1));
                }
                onItemsChange(updatedItems);
                setSnackbar({
                  open: true,
                  message: `Added ${product.itemName} to cart`,
                  type: "success",
                });
              }
            }
            // clear input after processing single match
            setBarcodeInput("");
            setBarcodeSearchResults([]);
            setShowBarcodeDropdown(false);
            return;
          }
        }

        // If multiple results, show dropdown
        setShowBarcodeDropdown(results && results.length > 0);
      } catch (err) {
        console.error(err);
        setBarcodeSearchResults([]);
        setShowBarcodeDropdown(false);
      } finally {
        setBarcodeSearching(false);
      }
    }, 300);

    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [barcodeInput, items, generalSettings]);

  // Page visibility handling - refocus when page becomes visible
  useEffect(() => {
    if (disabled) return;

    const handleVisibilityChange = () => {
      if (!document.hidden && barcodeInputRef.current) {
        // Page became visible, refocus the hidden input
        setTimeout(() => {
          refocusBarcodeInput();
        }, 100);
      }
    };

    const handleFocus = () => {
      // Window regained focus, refocus the hidden input
      if (barcodeInputRef.current) {
        setTimeout(() => {
          refocusBarcodeInput();
        }, 100);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [disabled, refocusBarcodeInput]);

  // Auto-refocus only when clicking outside editable elements
  useEffect(() => {
    if (disabled) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      const isEditableTarget =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable;

      if (!isEditableTarget) {
        refocusBarcodeInput();
      }
    };

    document.addEventListener("click", handleClick, true);

    return () => {
      document.removeEventListener("click", handleClick, true);
      if (refocusTimeoutRef.current) {
        clearTimeout(refocusTimeoutRef.current);
      }
    };
  }, [disabled, refocusBarcodeInput]);

  // Initial focus on mount
  useEffect(() => {
    if (disabled) return;

    // Focus the hidden barcode input when component mounts
    const timer = setTimeout(() => {
      if (barcodeInputRef.current) {
        focusBarcodeInput();
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [disabled, focusBarcodeInput]);

  // Cleanup barcode timeout on unmount
  useEffect(() => {
    return () => {
      if (barcodeTimeoutRef.current) {
        clearTimeout(barcodeTimeoutRef.current);
      }
    };
  }, []);

  // Compute filtered and ordered columns based on settings
  const columns = useMemo(() => {
    // If no settings available, return default columns (all columns)
    if (!invoiceSettings?.salesInvoiceItemColumnVisibility) {
      return allColumns;
    }

    const columnVisibility =
      invoiceSettings.salesInvoiceItemColumnVisibility.columnVisibility || {};
    const columnOrder =
      invoiceSettings.salesInvoiceItemColumnVisibility.columnOrder || {};

    // Filter columns based on visibility
    const visibleColumns = allColumns.filter((col) => {
      // Action column is always visible (not in API)
      if (col.key === "action") {
        return true;
      }

      // Map UI key to API key for lookup
      const apiKey = forwardColumnKeyMapping[col.key] || col.key;
      // For quantity, check both "quantity" and "qty" (invoice-options uses "qty" in UI)
      if (col.key === "quantity") {
        return (
          columnVisibility["quantity"] === true ||
          columnVisibility["qty"] === true
        );
      }
      return columnVisibility[apiKey] === true;
    });

    // Order columns based on columnOrder
    const orderedColumns: typeof allColumns = [];
    const processedKeys = new Set<string>();

    // Sort positions and add columns in order
    const orderedPositions = Object.keys(columnOrder)
      .map((pos) => parseInt(pos))
      .sort((a, b) => a - b);

    orderedPositions.forEach((pos) => {
      const apiKey = columnOrder[pos.toString()];
      if (apiKey) {
        // Check visibility - for quantity, check both "quantity" and "qty"
        const isVisible =
          apiKey === "quantity" || apiKey === "qty"
            ? columnVisibility["quantity"] === true ||
            columnVisibility["qty"] === true
            : columnVisibility[apiKey] === true;

        if (isVisible) {
          // Map API key back to UI key
          const uiKey = reverseColumnKeyMapping[apiKey] || apiKey;
          // Handle "qty" → "quantity" mapping
          const finalUiKey = uiKey === "qty" ? "quantity" : uiKey;
          const column = visibleColumns.find((col) => col.key === finalUiKey);
          if (column && !processedKeys.has(finalUiKey)) {
            orderedColumns.push(column);
            processedKeys.add(finalUiKey);
          }
        }
      }
    });

    // Add any visible columns that weren't in the order
    visibleColumns.forEach((col) => {
      if (col.key !== "action" && !processedKeys.has(col.key)) {
        orderedColumns.push(col);
        processedKeys.add(col.key);
      }
    });

    // Always add action column at the end
    const actionColumn = visibleColumns.find((col) => col.key === "action");
    if (actionColumn) {
      orderedColumns.push(actionColumn);
    }

    return orderedColumns;
  }, [invoiceSettings?.salesInvoiceItemColumnVisibility]);

  const renderCell = (
    item: SaleItem,
    column: (typeof columns)[0],
    rowIndex: number
  ) => {
    const baseInputClass = `w-full bg-transparent outline-none text-sm leading-[18px] text-[#1E293B] placeholder:text-[#94A3B8] px-2 text-center ${disabled ? "cursor-not-allowed opacity-60" : ""
      }`;

    switch (column.key) {
      case "itemName":
        const inputRef = dropdownRefs.current[rowIndex];
        const rect = inputRef?.getBoundingClientRect();

        return (
          <div
            className="relative w-full"
            ref={(el) => {
              if (el) dropdownRefs.current[rowIndex] = el;
            }}
          >
            <input
              type="text"
              value={
                searchQuery[rowIndex] !== undefined
                  ? searchQuery[rowIndex]
                  : item.itemName
              }
              onChange={(e) => {
                if (disabled) return;
                const query = e.target.value;
                setSearchQuery((prev) => ({ ...prev, [rowIndex]: query }));
              }}
              disabled={disabled}
              className={baseInputClass}
              placeholder="Search item..."
            />
            {!disabled && showDropdown[rowIndex] && rect && (
              <div
                className="fixed w-[300px] bg-white border border-[#94A3B8]/20 rounded-lg shadow-lg max-h-60 overflow-y-auto z-[9999]"
                style={{
                  top: `${rect.bottom + 4}px`,
                  left: `${rect.left}px`,
                }}
                onMouseDown={(e) => e.stopPropagation()}
              >
                {isSearching[rowIndex] ? (
                  <div className="px-4 py-3 text-center text-sm text-[#94A3B8]">
                    Searching...
                  </div>
                ) : searchResults[rowIndex] &&
                  searchResults[rowIndex].length > 0 ? (
                  searchResults[rowIndex].map((product) => (
                    <div
                      key={product.id}
                      onClick={() =>
                        !disabled && handleProductSelect(rowIndex, product)
                      }
                      className="px-4 py-2 hover:bg-[rgba(79,70,229,0.08)] cursor-pointer border-b border-[#94A3B8]/10 last:border-b-0"
                    >
                      <div className="font-medium text-sm text-[#1E293B] text-left">
                        {product.itemName}
                      </div>
                      <div className="text-xs text-[#94A3B8] flex gap-3 text-left">
                        <span>
                          Stock:{" "}
                          <span
                            className={
                              calculateAvailableStock(product) > 0
                                ? "text-green-600"
                                : "text-red-600"
                            }
                          >
                            {calculateAvailableStock(product)}
                          </span>
                        </span>
                        <span>Barcode: {product.barcode || "N/A"}</span>
                        <span>₹{parseFloat(product.salePrice).toFixed(2)}</span>
                      </div>
                    </div>
                  ))
                ) : searchQuery[rowIndex] &&
                  searchQuery[rowIndex].length >= 2 ? (
                  <div className="flex flex-col">
                    <div className="px-4 py-3 text-[#94A3B8] text-sm">
                      No products found
                    </div>
                    <button
                      type="button"
                      className="px-4 py-2 text-sm font-medium text-[#4F46E5] hover:bg-[rgba(79,70,229,0.08)] border-t border-[rgba(148,163,184,0.1)] transition-colors w-full text-left"
                      onClick={(e) => {
                        if (disabled) return;
                        e.stopPropagation();
                        handleCreateNewProduct(rowIndex, searchQuery[rowIndex]);
                        setShowDropdown((prev) => ({
                          ...prev,
                          [rowIndex]: false,
                        }));
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      disabled={disabled}
                    >
                      + Add new item
                    </button>
                  </div>
                ) : (
                  <div className="px-4 py-3 text-[#94A3B8] text-sm">
                    Type at least 2 characters to search
                  </div>
                )}
              </div>
            )}
          </div>
        );
      case "itemCode":
        return (
          <input
            type="text"
            value={item.productCode || ""}
            onChange={(e) =>
              !disabled &&
              handleFieldChange(rowIndex, "productCode", e.target.value)
            }
            disabled={disabled}
            className={baseInputClass}
            placeholder="Code"
          />
        );
      case "barcode":
        return (
          <input
            type="text"
            value={item.barcode}
            className={baseInputClass}
            placeholder="Barcode"
            disabled
          />
        );
      case "hsnCode":
        return (
          <input
            type="text"
            value={item.hsnCode || ""}
            onChange={(e) =>
              !disabled &&
              handleFieldChange(rowIndex, "hsnCode", e.target.value)
            }
            disabled={disabled}
            className={baseInputClass}
            placeholder="HSN Code"
          />
        );
      case "unit":
        const unitRef = unitDropdownRefs.current[rowIndex];
        const unitRect = unitRef?.getBoundingClientRect();

        return (
          <div
            className="relative w-full flex justify-center"
            ref={(el) => {
              if (el) unitDropdownRefs.current[rowIndex] = el;
            }}
          >
            <div
              className={`bg-transparent rounded-lg px-2 flex items-center justify-center gap-1 ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                }`}
              onClick={() => {
                if (disabled) return;
                setUnitDropdownOpen((prev) => ({
                  ...prev,
                  [rowIndex]: !prev[rowIndex],
                }));
              }}
            >
              <span className="text-[#1E293B] text-sm leading-[18px]">
                {item.unit}
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                className="text-[#64748B]"
                style={{
                  transform: unitDropdownOpen[rowIndex]
                    ? "rotate(180deg)"
                    : "rotate(0deg)",
                  transition: "transform 0.2s ease",
                }}
              >
                <path
                  d="M6 8.59L12 14.59L18 8.59"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
            </div>

            {!disabled && unitDropdownOpen[rowIndex] && unitRect && (
              <div
                className="fixed bg-white rounded-lg shadow-lg border border-[rgba(148,163,184,0.3)] overflow-hidden z-[9999]"
                style={{
                  width: "80px",
                  top: `${unitRect.bottom + 4}px`,
                  left: `${unitRect.left}px`,
                }}
              >
                {["NOS", "MTR", "LTR", "KGS", "PCS"].map((unit) => (
                  <div
                    key={unit}
                    className="px-3 py-2 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors"
                    onClick={() => {
                      if (disabled) return;
                      handleFieldChange(rowIndex, "unit", unit as Unit);
                      setUnitDropdownOpen((prev) => ({
                        ...prev,
                        [rowIndex]: false,
                      }));
                    }}
                  >
                    <span className="text-[#1E293B] text-sm leading-[18px] block text-center">
                      {unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      case "quantity":
        // Units that should support decimal quantities
        const decimalUnits: Unit[] = ["KGS", "LTR", "MTR"];
        const allowsDecimal = decimalUnits.includes(item.unit);
        
        // Use local input value if available, otherwise use the item quantity
        const displayValue = quantityInputValue[rowIndex] !== undefined
          ? quantityInputValue[rowIndex]
          : item.quantity.toString();
        
        return (
          <input
            type="text"
            value={displayValue}
            onChange={(e) => {
              if (disabled) return;
              const rawValue = e.target.value;

              // Update local input value to preserve intermediate states (e.g., "1.")
              setQuantityInputValue((prev) => ({ ...prev, [rowIndex]: rawValue }));

              // Allow clearing the field temporarily
              if (rawValue === "") {
                handleFieldChange(rowIndex, "quantity", 0);
                return;
              }

              // For decimal units, validate the input pattern allows decimals
              if (allowsDecimal) {
                // Allow decimal input: numbers, single decimal point, and digits after decimal
                // Pattern: optional negative, digits, optional decimal point with digits
                const decimalPattern = /^-?\d*\.?\d*$/;
                if (!decimalPattern.test(rawValue)) {
                  // Invalid input, don't update quantity but keep the display value
                  return;
                }
                
                // If the value ends with "." or is just ".", don't parse yet (preserve intermediate state)
                if (rawValue === "." || rawValue.endsWith(".")) {
                  // Keep the display value but don't update the actual quantity yet
                  return;
                }
                
                // Parse as float for decimal units
                const newQuantity = parseFloat(rawValue);
                if (isNaN(newQuantity)) {
                  return;
                }

              // Validate quantity against available stock if stopSaleOnNegativeStock is enabled
              if (
                generalSettings?.stopSaleOnNegativeStock &&
                item.availableStock !== undefined
              ) {
                if (newQuantity > item.availableStock) {
                  setSnackbar({
                    open: true,
                    message: `Quantity cannot exceed available stock (${item.availableStock} units)`,
                    type: "error",
                  });
                    // Reset to previous value
                    setQuantityInputValue((prev) => {
                      const updated = { ...prev };
                      delete updated[rowIndex];
                      return updated;
                    });
                  return; // Don't update quantity
                }
              }

              handleFieldChange(rowIndex, "quantity", newQuantity);
              } else {
                // For non-decimal units, only allow integers
                // Remove any non-digit characters
                const integerValue = rawValue.replace(/[^\d]/g, "");
                const newQuantity = integerValue === "" ? 0 : parseInt(integerValue, 10);

                // Validate quantity against available stock if stopSaleOnNegativeStock is enabled
                if (
                  generalSettings?.stopSaleOnNegativeStock &&
                  item.availableStock !== undefined
                ) {
                  if (newQuantity > item.availableStock) {
                    setSnackbar({
                      open: true,
                      message: `Quantity cannot exceed available stock (${item.availableStock} units)`,
                      type: "error",
                    });
                    // Reset to previous value
                    setQuantityInputValue((prev) => {
                      const updated = { ...prev };
                      delete updated[rowIndex];
                      return updated;
                    });
                    return; // Don't update quantity
                  }
                }

                handleFieldChange(rowIndex, "quantity", newQuantity);
              }
            }}
            onBlur={(e) => {
              // On blur, ensure the value is properly formatted and clear local state
              const rawValue = e.target.value;
              
              // Clear local input value
              setQuantityInputValue((prev) => {
                const updated = { ...prev };
                delete updated[rowIndex];
                return updated;
              });
              
              if (rawValue === "" || rawValue === "." || rawValue === "-") {
                handleFieldChange(rowIndex, "quantity", 0);
                return;
              }
              
              if (allowsDecimal) {
                const parsed = parseFloat(rawValue);
                if (!isNaN(parsed)) {
                  handleFieldChange(rowIndex, "quantity", parsed);
                } else {
                  handleFieldChange(rowIndex, "quantity", 0);
                }
              } else {
                const parsed = parseInt(rawValue, 10);
                if (!isNaN(parsed)) {
                  handleFieldChange(rowIndex, "quantity", parsed);
                } else {
                  handleFieldChange(rowIndex, "quantity", 0);
                }
              }
            }}
            onFocus={() => {
              // When focused, initialize local value if not already set
              if (quantityInputValue[rowIndex] === undefined) {
                setQuantityInputValue((prev) => ({
                  ...prev,
                  [rowIndex]: item.quantity.toString(),
                }));
              }
            }}
            disabled={disabled}
            className={baseInputClass}
            placeholder="0"
            inputMode={allowsDecimal ? "decimal" : "numeric"}
          />
        );
      case "rate":
        // Rate should use salePrice from purchase
        return (
          <input
            type="text"
            value={item.rate || 0}
            onChange={(e) => {
              if (disabled) return;
              const value = parseFloat(e.target.value) || 0;
              handleFieldChange(rowIndex, "rate", value);
            }}
            disabled={disabled}
            className={baseInputClass}
            placeholder="0.00"
          />
        );
      case "sRate":
        // S.Rate is calculated similar to P.Rate (exact rate after discount and adjustment)
        return (
          <input
            type="text"
            value={item.sRate || item.rateAfterDiscAdj || 0}
            className={baseInputClass}
            placeholder="0.00"
            disabled
          />
        );
      case "discountAmount":
        return (
          <input
            type="text"
            value={item.discountAmount}
            onChange={(e) => {
              if (disabled) return;
              const discountAmount = parseFloat(e.target.value) || 0;
              const discountPercent = calculateDiscountPercent(
                item.rate || 0,
                discountAmount
              );
              // Update both amount and percent
              const updatedItem = { ...item, discountAmount, discountPercent };
              const updatedItems = [...items];
              updatedItems[rowIndex] = updatedItem;
              onItemsChange(updatedItems);
            }}
            disabled={disabled}
            className={baseInputClass}
            placeholder="0.00"
          />
        );
      case "discountPercent":
        return (
          <input
            type="text"
            value={item.discountPercent}
            onChange={(e) => {
              if (disabled) return;
              const discountPercent = parseFloat(e.target.value) || 0;
              const discountAmount = calculateDiscountAmount(
                item.rate || 0,
                discountPercent
              );
              // Update both percent and amount
              const updatedItem = { ...item, discountPercent, discountAmount };
              const updatedItems = [...items];
              updatedItems[rowIndex] = updatedItem;
              onItemsChange(updatedItems);
            }}
            disabled={disabled}
            className={baseInputClass}
            placeholder="0%"
          />
        );
      case "adjustment":
        return (
          <input
            type="text"
            value={item.adjustment}
            onChange={(e) =>
              !disabled &&
              handleFieldChange(
                rowIndex,
                "adjustment",
                parseFloat(e.target.value) || 0
              )
            }
            disabled={disabled}
            className={baseInputClass}
            placeholder="0.00"
          />
        );
      case "taxPercent":
        const taxRef = taxDropdownRefs.current[rowIndex];
        const taxRect = taxRef?.getBoundingClientRect();
        const taxOptions = [0, 5, 10, 12, 18];

        return (
          <div
            className="relative w-full flex justify-center"
            ref={(el) => {
              if (el) taxDropdownRefs.current[rowIndex] = el;
            }}
          >
            <div
              className={`bg-transparent rounded-lg px-2 flex items-center justify-center gap-1 ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                }`}
              onClick={() => {
                if (disabled) return;
                setTaxDropdownOpen((prev) => ({
                  ...prev,
                  [rowIndex]: !prev[rowIndex],
                }));
              }}
            >
              <span className="text-[#1E293B] text-sm leading-[18px]">
                {item.taxPercent}%
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                className="text-[#64748B]"
                style={{
                  transform: taxDropdownOpen[rowIndex]
                    ? "rotate(180deg)"
                    : "rotate(0deg)",
                  transition: "transform 0.2s ease",
                }}
              >
                <path
                  d="M6 8.59L12 14.59L18 8.59"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
            </div>

            {!disabled && taxDropdownOpen[rowIndex] && taxRect && (
              <div
                className="fixed bg-white rounded-lg shadow-lg border border-[rgba(148,163,184,0.3)] overflow-hidden z-[9999]"
                style={{
                  width: "100px",
                  top: `${taxRect.bottom + 4}px`,
                  left: `${taxRect.left}px`,
                }}
              >
                {taxOptions.map((tax) => (
                  <div
                    key={tax}
                    className="px-3 py-2 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors"
                    onClick={() => {
                      if (disabled) return;
                      handleFieldChange(rowIndex, "taxPercent", tax);
                      setTaxDropdownOpen((prev) => ({
                        ...prev,
                        [rowIndex]: false,
                      }));
                    }}
                  >
                    <span className="text-[#1E293B] text-sm leading-[18px] block text-center">
                      {tax}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      case "mrp":
        return (
          <input
            type="text"
            value={item.mrp}
            onChange={(e) =>
              !disabled &&
              handleFieldChange(
                rowIndex,
                "mrp",
                parseFloat(e.target.value) || 0
              )
            }
            disabled={disabled}
            className={baseInputClass}
            placeholder="0.00"
          />
        );
      case "estimateAmount":
        return (
          <input
            type="text"
            value={item.estimateAmount || 0}
            className={baseInputClass}
            placeholder="0.00"
            disabled
          />
        );
      case "expiryDate":
        return (
          <CustomDateInput
            value={item.expiryDate || ""}
            onChange={(e) =>
              !disabled &&
              handleFieldChange(rowIndex, "expiryDate", e.target.value)
            }
            disabled={disabled}
            className={baseInputClass}
          />
        );
      case "manufactureDate":
        return (
          <CustomDateInput
            value={item.manufactureDate || ""}
            onChange={(e) =>
              !disabled &&
              handleFieldChange(rowIndex, "manufactureDate", e.target.value)
            }
            disabled={disabled}
            className={baseInputClass}
          />
        );
      case "totalAmount":
        // Total Amount depends on Tax Inclusive mode
        const rateAfterDiscAdj = item.rateAfterDiscAdj || 0;
        const quantity = item.quantity || 0;
        const baseAmount = rateAfterDiscAdj * quantity;
        const taxPercent = item.taxPercent || 0;

        let totalAmount = 0;
        if (isTaxInclusive) {
          // Tax Inclusive: Total = baseAmount (tax is already included)
          totalAmount = baseAmount;
        } else {
          // Tax Exclusive: Total = baseAmount + tax
          const taxAmount = (baseAmount * taxPercent) / 100;
          totalAmount = baseAmount + taxAmount;
        }

        return (
          <input
            type="text"
            value={totalAmount.toFixed(2)}
            className={baseInputClass}
            placeholder="0.00"
            disabled
          />
        );
      case "action":
        if (disabled) return null;
        return (
          <button
            onClick={() => handleDeleteRow(rowIndex)}
            className="text-[#4F46E5] hover:text-[#4338CA] mx-auto flex items-center justify-center"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M15 5L5 15M5 5L15 15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="w-full pb-4">
      {/* Visible Barcode Scanner Input - always shown in UI */}

      <div className="flex pb-4 gap-12 w-[495px]">
        <div className="flex justify-between items-center w-[495px]">
          <div className="h-[27px] flex items-center">
            <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
              Barcode
            </label>
          </div>
          <div
            className="flex justify-end items-center w-[374px] relative"
            ref={barcodeContainerRef}
          >
            <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[374px] h-12 px-6 flex items-center">
              <input
                ref={barcodeInputRef}
                type="text"
                placeholder="Search barcode..."
                value={barcodeInput}
                onChange={(e) => handleBarcodeInputChange(e.target.value)}
                onKeyDown={handleBarcodeKeyDown}
                disabled={disabled}
                className="bg-transparent outline-none w-full text-base leading-[21px] text-[#64748B] placeholder:text-[#94A3B8] disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            {/* Barcode search dropdown (visible input) */}
            {!disabled && showBarcodeDropdown && (() => {
              const barcodeRect = barcodeContainerRef.current?.getBoundingClientRect();
              return barcodeRect ? (
                <div
                  className="fixed w-[374px] bg-white border border-[#94A3B8]/20 rounded-lg shadow-lg max-h-60 overflow-y-auto z-[9999]"
                  style={{
                    top: `${barcodeRect.bottom + 8}px`,
                    left: `${barcodeRect.left}px`,
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                >
                {barcodeSearching ? (
                  <div className="px-4 py-3 text-center text-sm text-[#94A3B8]">
                    Searching...
                  </div>
                ) : barcodeSearchResults && barcodeSearchResults.length > 0 ? (
                  barcodeSearchResults.map((br) => (
                    <div
                      key={br.id}
                      onClick={async () => {
                        // use existing handleBarcodeScan logic by passing the barcode
                        if (disabled) return;
                        try {
                          await handleBarcodeScan(br.barcode);
                        } catch (err) {
                          console.error(err);
                        }
                      }}
                      className="px-4 py-2 hover:bg-[rgba(79,70,229,0.08)] cursor-pointer border-b border-[#94A3B8]/10 last:border-b-0"
                    >
                      <div className="font-medium text-sm text-[#1E293B] text-left">
                        {br.product?.itemName || br.barcode}
                      </div>
                      <div className="text-xs text-[#94A3B8] flex gap-3 text-left">
                        <span>Barcode: {br.barcode}</span>
                        <span>Product: {br.product?.productCode || "N/A"}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="px-4 py-3 text-[#94A3B8] text-sm">
                    No barcodes found
                  </div>
                )}
              </div>
            ) : null;
            })()}

            {/* {!disabled && showDropdown[rowIndex] && rect && (
              <div
                className="fixed w-[300px] bg-white border border-[#94A3B8]/20 rounded-lg shadow-lg max-h-60 overflow-y-auto z-[9999]"
                style={{
                  top: `${rect.bottom + 4}px`,
                  left: `${rect.left}px`,
                }}
                onMouseDown={(e) => e.stopPropagation()}
              >
                {isSearching[rowIndex] ? (
                  <div className="px-4 py-3 text-center text-sm text-[#94A3B8]">
                    Searching...
                  </div>
                ) : searchResults[rowIndex] &&
                  searchResults[rowIndex].length > 0 ? (
                  searchResults[rowIndex].map((product) => (
                    <div
                      key={product.id}
                      onClick={() =>
                        !disabled && handleProductSelect(rowIndex, product)
                      }
                      className="px-4 py-2 hover:bg-[rgba(79,70,229,0.08)] cursor-pointer border-b border-[#94A3B8]/10 last:border-b-0"
                    >
                      <div className="font-medium text-sm text-[#1E293B] text-left">
                        {product.itemName}
                      </div>
                      <div className="text-xs text-[#94A3B8] flex gap-3 text-left">
                        <span>
                          Stock:{" "}
                          <span
                            className={
                              calculateAvailableStock(product) > 0
                                ? "text-green-600"
                                : "text-red-600"
                            }
                          >
                            {calculateAvailableStock(product)}
                          </span>
                        </span>
                        <span>Barcode: {product.barcode || "N/A"}</span>
                        <span>₹{parseFloat(product.salePrice).toFixed(2)}</span>
                      </div>
                    </div>
                  ))
                ) : searchQuery[rowIndex] &&
                  searchQuery[rowIndex].length >= 2 ? (
                  <div className="flex flex-col">
                    <div className="px-4 py-3 text-[#94A3B8] text-sm">
                      No products found
                    </div>
                    <button
                      type="button"
                      className="px-4 py-2 text-sm font-medium text-[#4F46E5] hover:bg-[rgba(79,70,229,0.08)] border-t border-[rgba(148,163,184,0.1)] transition-colors w-full text-left"
                      onClick={(e) => {
                        if (disabled) return;
                        e.stopPropagation();
                        handleCreateNewProduct(rowIndex, searchQuery[rowIndex]);
                        setShowDropdown((prev) => ({
                          ...prev,
                          [rowIndex]: false,
                        }));
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      disabled={disabled}
                    >
                      + Add new item
                    </button>
                  </div>
                ) : (
                  <div className="px-4 py-3 text-[#94A3B8] text-sm">
                    Type at least 2 characters to search
                  </div>
                )}
              </div>
            )} */}
          </div>
        </div>
      </div>

      {/* Table Container with rounded corners */}
      <div className="rounded-2xl border border-[#94A3B8]/20 mb-2 overflow-hidden">
        <div className="overflow-x-auto">
          <div className="inline-block min-w-full">
            {/* Table Header */}
            <div className="bg-[rgba(79,70,229,0.12)] h-14 flex items-center border-b border-[#F6F7FB]">
              <div className="flex items-center h-full">
                {/* S.No column */}
                <div className="flex items-center justify-center h-full px-3 w-14">
                  <span className="text-[#1E293B] font-semibold text-sm leading-[18px] whitespace-nowrap">
                    S.No
                  </span>
                </div>
                <div className="w-[0.4px] h-14 bg-[#FFFFFF]" />

                {columns.map((col, index) => (
                  <React.Fragment key={col.key}>
                    <div
                      className="flex items-center justify-center h-full px-3"
                      style={{
                        width: `${col.width}px`,
                        minWidth: `${col.width}px`,
                      }}
                    >
                      <span className="text-[#1E293B] font-semibold text-sm leading-[18px] whitespace-nowrap">
                        {col.label}
                      </span>
                    </div>
                    {index < columns.length - 1 && (
                      <div className="w-[0.4px] h-14 bg-[#FFFFFF]" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Table Body */}
            <div className="bg-white">
              {items.map((item, rowIndex) => (
                <div
                  key={item.sequenceNumber}
                  className="h-[51px] flex items-center border-t-[0.4px] border-[#94A3B8]"
                >
                  {/* S.No column */}
                  <div className="flex items-center justify-center h-full px-3 w-14">
                    <span className="text-[#1E293B] text-sm">
                      {rowIndex + 1}
                    </span>
                  </div>
                  <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />

                  {columns.map((col, colIndex) => (
                    <React.Fragment key={col.key}>
                      <div
                        className="flex items-center justify-center h-full"
                        style={{
                          width: `${col.width}px`,
                          minWidth: `${col.width}px`,
                        }}
                      >
                        {renderCell(item, col, rowIndex)}
                      </div>
                      {colIndex < columns.length - 1 && (
                        <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Snackbar */}
      {snackbar.open && (
        <div
          className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg text-white transition-opacity duration-300 z-[10000] ${snackbar.type === "success" ? "bg-green-600" : "bg-red-600"
            }`}
          role="status"
        >
          {snackbar.message}
        </div>
      )}
    </div>
  );
};
