"use client";

import React, { useState, useRef, useEffect } from "react";
import { PurchaseItem, Unit } from "../types/purchaseTypes";
import {
  recalculateItem,
  calculateDiscountPercent,
  calculateDiscountAmount,
  calculateTaxPercent,
  calculateTaxAmountFromPercent,
  calculateEstimatePercent,
  calculateEstimateAmountFromPercent,
  calculateTaxAmount,
  calculateRateAfterDiscAdj,
} from "../utils/calculations";
import BarcodePrintPreview from "./BarcodePrintPreview";
import BarcodeQuantityPopup from "./BarcodeQuantityPopup";
import { fetchProducts, ProductApiResponse } from "../services/productApi";
import {
  fetchCategories,
  getCategoryIdByName,
  CategoryResponse,
} from "../services/categoryApi";
import { CustomDateInput } from "@/components/CustomDateInput";
import { createProduct } from "../services/createProductApi";
import { useAuthContext } from "../../../../../context/AuthContext";
import { PurchaseSettingsResponse, PurchaseInvoiceSettingsRequest } from "../../../settings/purchase-options/services/purchaseSettingsApi";
import { ProductEditWarningModal } from "./ProductEditWarningModal";

interface PurchaseItemsTableProps {
  items: PurchaseItem[];
  onItemsChange: (items: PurchaseItem[]) => void;
  isTaxInclusive?: boolean;
  purchaseType?: string;
  vendorId?: string;
  columnVisibility?: Record<string, boolean> | null;
  disabled?: boolean;
  settings?: PurchaseSettingsResponse | PurchaseInvoiceSettingsRequest | Record<string, unknown> | null;
}

const PurchaseItemsTableBase: React.FC<PurchaseItemsTableProps> = ({
  items,
  onItemsChange,
  isTaxInclusive = false,
  purchaseType = "GENERAL",
  vendorId,
  columnVisibility,
  disabled = false,
  settings,
}) => {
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
  const [isEditingRow, setIsEditingRow] = useState<{ [key: number]: boolean }>(
    {}
  );
  const [unitDropdownOpen, setUnitDropdownOpen] = useState<{
    [key: number]: boolean;
  }>({});
  const [taxDropdownOpen, setTaxDropdownOpen] = useState<{
    [key: number]: boolean;
  }>({});
  const [estDropdownOpen, setEstDropdownOpen] = useState<{
    [key: number]: boolean;
  }>({});
  const [customEstInput, setCustomEstInput] = useState<{
    [key: number]: string;
  }>({});
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState<{
    [key: number]: boolean;
  }>({});
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [categoryIdMap, setCategoryIdMap] = useState<string>("");
  const [, setScrollTrigger] = useState(0);
  const [isGeneratingBarcode, setIsGeneratingBarcode] = useState<{
    [key: number]: boolean;
  }>({});
  const [quantityPopupItem, setQuantityPopupItem] =
    useState<PurchaseItem | null>(null);
  const [previewItem, setPreviewItem] = useState<PurchaseItem | null>(null);
  const { isInitialized } = useAuthContext();
  const [focusedRateField, setFocusedRateField] = useState<{
    [key: number]: boolean;
  }>({});
  const [rateInputValue, setRateInputValue] = useState<{
    [key: number]: string;
  }>({});
  const [focusedSalePriceField, setFocusedSalePriceField] = useState<{
    [key: number]: boolean;
  }>({});
  const [salePriceInputValue, setSalePriceInputValue] = useState<{
    [key: number]: string;
  }>({});
  const [quantityInputValue, setQuantityInputValue] = useState<{
    [key: number]: string;
  }>({});
  const dropdownRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});
  const unitDropdownRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});
  const taxDropdownRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});
  const estDropdownRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});
  const categoryDropdownRefs = useRef<{ [key: number]: HTMLDivElement | null }>(
    {}
  );

  // Product edit warning state
  const [warningModalOpen, setWarningModalOpen] = useState(false);
  const [pendingEdit, setPendingEdit] = useState<{
    rowIndex: number;
    field: keyof PurchaseItem;
    value: PurchaseItem[keyof PurchaseItem];
  } | null>(null);

  // Track original product IDs to detect if we are editing an existing product
  const [originalProductIds, setOriginalProductIds] = useState<{ [key: number]: string }>({});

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

      Object.keys(estDropdownRefs.current).forEach((key) => {
        const numKey = parseInt(key);
        if (
          estDropdownRefs.current[numKey] &&
          !estDropdownRefs.current[numKey]?.contains(event.target as Node)
        ) {
          setEstDropdownOpen((prev) => ({ ...prev, [numKey]: false }));
        }
      });

      Object.keys(categoryDropdownRefs.current).forEach((key) => {
        const numKey = parseInt(key);
        if (
          categoryDropdownRefs.current[numKey] &&
          !categoryDropdownRefs.current[numKey]?.contains(event.target as Node)
        ) {
          setCategoryDropdownOpen((prev) => ({ ...prev, [numKey]: false }));
        }
      });
    };

    const handleScroll = () => {
      // Update scroll trigger to force re-render of dropdown position
      setScrollTrigger((prev) => prev + 1);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, []);

  const buildEmptyRow = (sequenceNumber: number): PurchaseItem => ({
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
    pRateProfit: 0,
    profitAmount: 0,
    purchaseAmount: 0,
    billedAmount: 0,
    saleAmount: 0,
    batch: "",
    manufactureDate: "",
    expiryDate: "",
    category: "general",
  });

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

  // Fetch categories on mount and update category ID map when purchaseType changes
  useEffect(() => {
    // Wait for auth to be initialized to avoid "No token getter" error
    if (!isInitialized) return;

    const loadCategories = async () => {
      try {
        const data = await fetchCategories();
        setCategories(data);
        const id = getCategoryIdByName(purchaseType, data);
        setCategoryIdMap(id);
      } catch (error) {
        console.error("Error loading categories:", error);
      }
    };
    loadCategories();
  }, [purchaseType, isInitialized]);

  // Save custom estimate percent when dropdown closes
  useEffect(() => {
    Object.keys(estDropdownOpen).forEach((key) => {
      const rowIndex = parseInt(key);
      // If dropdown just closed and we have a custom input value, save it
      if (
        !estDropdownOpen[rowIndex] &&
        customEstInput[rowIndex] !== undefined
      ) {
        const inputValue = customEstInput[rowIndex].trim();
        if (inputValue !== "") {
          const value = parseFloat(inputValue);
          if (!isNaN(value) && value >= 0 && items[rowIndex]) {
            // Only update if the value is different from current
            if (items[rowIndex].estimatePercent !== value) {
              handleFieldChange(rowIndex, "estimatePercent", value);
            }
          }
        }
        // Clear the custom input state after a delay
        setTimeout(() => {
          setCustomEstInput((prev) => {
            const newState = { ...prev };
            delete newState[rowIndex];
            return newState;
          });
        }, 200);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estDropdownOpen, customEstInput, items]);

  // Debounced product search
  useEffect(() => {
    const timers: { [key: number]: NodeJS.Timeout } = {};

    Object.keys(searchQuery).forEach((key) => {
      const rowIndex = parseInt(key);
      const query = searchQuery[rowIndex];

      if (query && query.length >= 2) {
        setIsSearching((prev) => ({ ...prev, [rowIndex]: true }));

        timers[rowIndex] = setTimeout(async () => {
          try {
            // Use categoryIdMap (category ID) instead of purchaseType
            const response = await fetchProducts(query, categoryIdMap);
            setSearchResults((prev) => ({
              ...prev,
              [rowIndex]: response.products,
            }));
            // Always show dropdown when search is complete (whether results found or not)
            setShowDropdown((prev) => ({ ...prev, [rowIndex]: true }));
          } catch (error) {
            console.error("Error fetching products:", error);
            setSearchResults((prev) => ({ ...prev, [rowIndex]: [] }));
            // Show dropdown even on error to display "No products found"
            setShowDropdown((prev) => ({ ...prev, [rowIndex]: true }));
          } finally {
            setIsSearching((prev) => ({ ...prev, [rowIndex]: false }));
          }
        }, 500); // 500ms debounce - industry standard for search
      } else if (query === "") {
        setShowDropdown((prev) => ({ ...prev, [rowIndex]: false }));
        setIsSearching((prev) => ({ ...prev, [rowIndex]: false }));
      }
    });

    return () => {
      Object.values(timers).forEach((timer) => clearTimeout(timer));
    };
  }, [searchQuery, categoryIdMap]);

  const handleProductSelect = (
    rowIndex: number,
    product: ProductApiResponse
  ) => {
    // Parse numeric values from API strings
    const purchasePrice = parseFloat(product.purchasePrice) || 0;
    const salePrice = parseFloat(product.salePrice) || 0;
    const mrpValue = parseFloat(product.mrp) || 0;
    const minQty = parseFloat(product.minQty) || 0;
    const gstRate = parseFloat(product.gstRate) || 0;

    const newItem: PurchaseItem = {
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
      rate: purchasePrice,
      pRate: purchasePrice,
      discountAmount: 0,
      discountPercent: 0,
      adjustment: 0,
      rateAfterDiscAdj: purchasePrice,
      taxPercent: gstRate,
      taxAmount: 0,
      estimatePercent: 0,
      estimateAmount: 0,
      purchaseCost: purchasePrice,
      billedCost: purchasePrice,
      mrp: mrpValue,
      salePrice: salePrice,
      pRateProfit: 0,
      profitAmount: 0,
      purchaseAmount: purchasePrice,
      billedAmount: purchasePrice,
      saleAmount: salePrice,
      batch: "",
      manufactureDate: "",
      expiryDate: "",
      category: product.category?.categoryName?.toLowerCase() || "general",
    };

    // Auto-apply tax from settings if product doesn't have tax defined
    // Or if the user wants to enforce settings tax (based on interpretaton "auto applied based on the settings")
    // Safe bet: if product tax is 0, apply default.
    if (!newItem.taxPercent && settings?.purchaseInvoiceGstPercent) {
      newItem.taxPercent = Number(settings.purchaseInvoiceGstPercent) || 0;
    }

    const recalculated = recalculateItem(newItem, isTaxInclusive);
    const updatedItems = [...items];
    updatedItems[rowIndex] = recalculated;

    // Check if there's already an empty row at the end
    const hasEmptyRow = updatedItems.some(
      (item, idx) => idx !== rowIndex && !item.itemName && !item.productId
    );

    // Only add a new empty row if one doesn't already exist
    if (!hasEmptyRow) {
      const emptyRow: PurchaseItem = {
        productId: "",
        productCode: "",
        itemName: "",
        barcode: "",
        sequenceNumber: updatedItems.length + 1,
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
        pRateProfit: 0,
        profitAmount: 0,
        purchaseAmount: 0,
        billedAmount: 0,
        saleAmount: 0,
        batch: "",
        manufactureDate: "",
        expiryDate: "",
        category: "general",
      };
      updatedItems.push(emptyRow);
    }

    onItemsChange(updatedItems);

    // Clear search query, editing state, search results, and close dropdown
    setSearchQuery((prev) => {
      const newQuery = { ...prev };
      delete newQuery[rowIndex];
      return newQuery;
    });
    setIsEditingRow((prev) => {
      const newState = { ...prev };
      delete newState[rowIndex];
      return newState;
    });
    setSearchResults((prev) => {
      const newResults = { ...prev };
      delete newResults[rowIndex];
      return newResults;
    });
    setShowDropdown((prev) => ({ ...prev, [rowIndex]: false }));

    // Store original product ID for this row to detect edits later
    console.log('[ProductEdit] Storing original product ID:', product.id, 'for row:', rowIndex);
    setOriginalProductIds(prev => {
      const updated = { ...prev, [rowIndex]: product.id };
      console.log('[ProductEdit] Updated originalProductIds:', updated);
      return updated;
    });
  };

  const handleCreateNewProduct = (rowIndex: number, itemName: string) => {
    if (!itemName.trim()) return;

    // Create a temporary product item for display only
    const tempId = `TEMP-${Date.now()}`;
    const newItem: PurchaseItem = {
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
      pRateProfit: 0,
      profitAmount: 0,
      purchaseAmount: 0,
      billedAmount: 0,
      saleAmount: 0,
      batch: "",
      manufactureDate: "",
      expiryDate: "",
      category: "general",
      isNewProduct: true, // Mark this as a newly created product
    };

    // Auto-apply tax from settings for new products
    if (settings?.purchaseInvoiceGstPercent) {
      newItem.taxPercent = Number(settings.purchaseInvoiceGstPercent) || 0;
    }

    const recalculated = recalculateItem(newItem, isTaxInclusive);
    const updatedItems = [...items];
    updatedItems[rowIndex] = recalculated;

    // Check if there's already an empty row at the end
    const hasEmptyRow = updatedItems.some(
      (item, idx) => idx !== rowIndex && !item.itemName && !item.productId
    );

    // Only add a new empty row if one doesn't already exist
    if (!hasEmptyRow) {
      const emptyRow: PurchaseItem = {
        productId: "",
        productCode: "",
        itemName: "",
        barcode: "",
        sequenceNumber: updatedItems.length + 1,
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
        pRateProfit: 0,
        profitAmount: 0,
        purchaseAmount: 0,
        billedAmount: 0,
        saleAmount: 0,
        batch: "",
        manufactureDate: "",
        expiryDate: "",
        category: "general",
      };
      updatedItems.push(emptyRow);
    }

    onItemsChange(updatedItems);

    // Clear search query, editing state, search results, and close dropdown
    setSearchQuery((prev) => {
      const newQuery = { ...prev };
      delete newQuery[rowIndex];
      return newQuery;
    });
    setIsEditingRow((prev) => {
      const newState = { ...prev };
      delete newState[rowIndex];
      return newState;
    });
    setSearchResults((prev) => {
      const newResults = { ...prev };
      delete newResults[rowIndex];
      return newResults;
    });
    setShowDropdown((prev) => ({ ...prev, [rowIndex]: false }));
  };

  const applyFieldChange = <K extends keyof PurchaseItem>(
    rowIndex: number,
    field: K,
    value: PurchaseItem[K]
  ) => {
    const updatedItems = [...items];
    const currentItem = { ...updatedItems[rowIndex] };

    // Update the changed field
    currentItem[field] = value;

    // Handle interlinked fields
    if (field === "discountAmount") {
      // When discount amount changes, calculate discount percent
      currentItem.discountPercent = calculateDiscountPercent(
        currentItem.rate,
        currentItem.discountAmount
      );
    } else if (field === "discountPercent") {
      // When discount percent changes, calculate discount amount
      currentItem.discountAmount = calculateDiscountAmount(
        currentItem.rate,
        currentItem.discountPercent
      );
    } else if (field === "taxAmount") {
      // When tax amount changes, calculate tax percent
      const rateAfterDiscAdj =
        currentItem.rate -
        (currentItem.discountAmount || 0) -
        (currentItem.adjustment || 0);
      currentItem.taxPercent = calculateTaxPercent(
        rateAfterDiscAdj,
        currentItem.quantity,
        currentItem.taxAmount || 0
      );
    } else if (field === "taxPercent") {
      // When tax percent changes, calculate tax amount
      const rateAfterDiscAdj =
        currentItem.rate -
        (currentItem.discountAmount || 0) -
        (currentItem.adjustment || 0);
      currentItem.taxAmount = calculateTaxAmountFromPercent(
        rateAfterDiscAdj,
        currentItem.quantity,
        currentItem.taxPercent
      );
    } else if (field === "estimateAmount") {
      // When estimate amount changes, calculate estimate percent
      const rateAfterDiscAdj = calculateRateAfterDiscAdj(currentItem);
      // Need to calculate tax amount to pass to calculateEstimatePercent
      const tempItem = { ...currentItem, rateAfterDiscAdj };
      const taxAmount = calculateTaxAmount(tempItem, isTaxInclusive);
      currentItem.estimatePercent = calculateEstimatePercent(
        rateAfterDiscAdj,
        currentItem.quantity,
        currentItem.estimateAmount || 0,
        taxAmount,
        isTaxInclusive
      );
    } else if (field === "estimatePercent") {
      // When estimate percent changes, calculate estimate amount
      const rateAfterDiscAdj =
        currentItem.rate -
        (currentItem.discountAmount || 0) -
        (currentItem.adjustment || 0);
      currentItem.estimateAmount = calculateEstimateAmountFromPercent(
        rateAfterDiscAdj,
        currentItem.quantity,
        currentItem.estimatePercent
      );
    }

    updatedItems[rowIndex] = currentItem;

    // Recalculate derived fields, but preserve manually edited purchaseCost
    const recalculated = recalculateItem(
      updatedItems[rowIndex],
      isTaxInclusive
    );

    // If purchaseCost was manually edited, don't overwrite it with the calculated value
    if (field === "purchaseCost") {
      recalculated.purchaseCost = value as number;
    }

    updatedItems[rowIndex] = recalculated;
    onItemsChange(updatedItems);
  };

  const handleFieldChange = <K extends keyof PurchaseItem>(
    rowIndex: number,
    field: K,
    value: PurchaseItem[K]
  ) => {
    // Check if we are editing a critical field of an existing product
    // Critical fields are those that define the product in the master catalog:
    // - itemName, barcode, hsnCode (identity)
    // - mrp, salePrice, rate/pRate (pricing)
    // Non-critical fields (invoice-specific): quantity, freeQuantity, batch, dates, discounts, tax
    const isCriticalField = ['itemName', 'barcode', 'hsnCode', 'mrp', 'salePrice', 'rate', 'pRate'].includes(field as string);
    const hasOriginalProduct = !!originalProductIds[rowIndex];
    const currentItem = items[rowIndex];

    // Also check if the value is actually changing
    const isValueChanging = currentItem[field] !== value;

    if (isCriticalField && hasOriginalProduct && isValueChanging && !currentItem.isNewProduct) {
      setPendingEdit({ rowIndex, field, value });
      setWarningModalOpen(true);
      return;
    }

    applyFieldChange(rowIndex, field, value);
  };

  const handleUpdateSystem = () => {
    if (pendingEdit) {
      const { rowIndex, field, value } = pendingEdit;

      // Apply the pending change
      applyFieldChange(rowIndex, field, value);

      // After the user has confirmed "Update System" once for this row,
      // stop showing the warning again for subsequent edits in this row
      setOriginalProductIds((prev) => {
        const next = { ...prev };
        delete next[rowIndex];
        return next;
      });

      setPendingEdit(null);
      setWarningModalOpen(false);
    }
  };

  const handleCreateNewProductFromEdit = () => {
    if (pendingEdit) {
      const { rowIndex, field, value } = pendingEdit;
      const updatedItems = [...items];
      const currentItem = { ...updatedItems[rowIndex] };

      // Clear product ID to treat as new, but keep other details (or maybe generate new temp ID/code)
      // Spec: "if not needed add this as a new product" -> implies detaching from original product
      currentItem.productId = "";
      currentItem.productCode = ""; // Clear code or let backend generate new one
      currentItem.barcode = "";     // Clear barcode to avoid conflict
      currentItem.isNewProduct = true; // Mark as new

      // Also remove from originalProductIds tracking so subsequent edits don't trigger warning again for this session
      setOriginalProductIds(prev => {
        const next = { ...prev };
        delete next[rowIndex];
        return next;
      });

      // Update the modified field
      (currentItem as Record<string, unknown>)[field as string] = value;

      updatedItems[rowIndex] = currentItem;

      // We need to apply the change through applyFieldChange logic to handle recalculations
      // But we first needed to update the identity fields above.
      // So let's push the identity changes first, then apply the specific field change.

      // Wait, applyFieldChange uses 'items' from closure which is stale? No, 'items' is prop/state.
      // But applyFieldChange creates a copy of 'items'. If we want to chain updates...

      // Let's modify applyFieldChange to accept an item to modify, OR just replicate the logic here.
      // Easiest is to update the item identity in the array, then call onItemsChange, 
      // then call applyFieldChange (which pulls from items prop... wait, React state updates are async).

      // Better: Manually apply both changes here.

      // 1. Apply field change logic (re-using logic from applyFieldChange partially)
      // We can't easily call applyFieldChange because it reads from 'items' prop which won't have the cleared ID yet within this render cycle.

      // So let's construct the fully updated item here.

      // ... Recalculate logic ...
      if (field === "discountAmount") {
        currentItem.discountPercent = calculateDiscountPercent(currentItem.rate, currentItem.discountAmount);
      } else if (field === "discountPercent") {
        currentItem.discountAmount = calculateDiscountAmount(currentItem.rate, currentItem.discountPercent);
      } // ... other dependant fields usually depend on amounts/rates, not name/mrp/saleprice (except maybe mrp affecting margin)

      // Re-run recalculate
      const recalculated = recalculateItem(currentItem, isTaxInclusive);
      updatedItems[rowIndex] = recalculated;

      onItemsChange(updatedItems);

      setPendingEdit(null);
      setWarningModalOpen(false);
    }
  };

  const handleDeleteRow = (rowIndex: number) => {
    // Always keep at least one empty row for new entry
    if (items.length <= 1) {
      onItemsChange([buildEmptyRow(1)]);
      return;
    }

    const updatedItems = items
      .filter((_, index) => index !== rowIndex)
      .map((item, index) => ({ ...item, sequenceNumber: index + 1 }));

    if (updatedItems.length === 0) {
      onItemsChange([buildEmptyRow(1)]);
    } else {
      onItemsChange(updatedItems);
    }
  };

  // Helper function to determine if an item is a service based on itemName
  const isServiceItem = (itemName: string): boolean => {
    const serviceKeywords = [
      "repair",
      "service",
      "maintenance",
      "installation",
      "consultation",
      "support",
      "cleaning",
      "inspection",
    ];
    const lowerName = itemName.toLowerCase();
    return serviceKeywords.some((keyword) => lowerName.includes(keyword));
  };

  const handleGenerateBarcode = async (rowIndex: number) => {
    const item = items[rowIndex];

    // Validate required fields
    if (!item.itemName || !item.itemName.trim()) {
      alert("Please enter an item name first");
      return;
    }

    if (!vendorId) {
      alert("Please select a vendor first");
      return;
    }

    try {
      setIsGeneratingBarcode((prev) => ({ ...prev, [rowIndex]: true }));

      // Determine if this is a service
      const isService = isServiceItem(item.itemName);

      // Generate a product code if not provided
      // Use first 3-4 uppercase letters of item name + timestamp for uniqueness
      const generateProductCode = (): string => {
        if (item.productCode && item.productCode.trim() !== "") {
          return item.productCode.trim();
        }
        const nameParts = item.itemName.trim().split(/\s+/);
        const prefix =
          nameParts
            .map((part) => part.charAt(0).toUpperCase())
            .join("")
            .substring(0, 4) || "PROD";
        return `${prefix}${Date.now().toString().slice(-6)}`;
      };

      // Prepare product data for API
      const productCode = generateProductCode();
      const itemName = item.itemName.trim();
      const mrp = item.mrp || 0;
      const salePrice = item.salePrice || item.purchaseCost || 0;
      const purchasePrice = item.purchaseCost || 0;

      // Additional validation
      if (!productCode || productCode.trim() === "") {
        alert(
          "Unable to generate product code. Please enter a product code manually."
        );
        return;
      }

      if (itemName.length < 2) {
        alert("Item name must be at least 2 characters long.");
        return;
      }

      if (salePrice <= 0) {
        alert("Sale price must be greater than 0.");
        return;
      }

      if (purchasePrice <= 0) {
        alert("Purchase price must be greater than 0.");
        return;
      }

      const quantity = Math.max(0, item.quantity || 0);
      if (quantity <= 0) {
        alert("Quantity must be greater than 0.");
        return;
      }

      const productData = {
        productCode: productCode,
        itemName: itemName,
        mrp: mrp === 0 ? null : Math.max(0, mrp),
        salePrice: Math.max(0, salePrice),
        purchasePrice: Math.max(0, purchasePrice),
        status: "active",
        isService: isService,
        isTaxable: true,
        isReturnable: !isService, // Services are typically not returnable
        isExchangeable: !isService, // Services are typically not exchangeable
        qty: Math.max(0, item.quantity || 0),
        minQty: Math.max(0, item.minQuantity || 0),
        supplierId: vendorId,
        // categoryId and unitId will be auto-assigned by the API based on isService and itemName
      };

      // Log the exact request body that will be sent
      console.log("=== GENERATE BARCODE - REQUEST BODY ===");
      console.log("Product Data Object:", productData);
      console.log("JSON Stringified:", JSON.stringify(productData, null, 2));
      console.log("=====================================");

      const createdProduct = await createProduct(productData);

      // Update the item with the new barcode and product data
      const updatedItems = [...items];
      updatedItems[rowIndex] = {
        ...updatedItems[rowIndex],
        productId: createdProduct.id,
        productCode: createdProduct.productCode,
        barcode: createdProduct.barcode,
        isNewProduct: false, // Clear the flag since product is now created
      };

      onItemsChange(updatedItems);
    } catch (error) {
      console.error("Error generating barcode:", error);

      // Extract more detailed error message
      let errorMessage = "Failed to generate barcode";

      if (error instanceof Error) {
        errorMessage = error.message;

        // Handle specific error cases
        if (
          error.message.includes("500") ||
          error.message.includes("Internal Server Error")
        ) {
          errorMessage =
            "Server error occurred. Please try again later or contact support.";
        } else if (
          error.message.includes("401") ||
          error.message.includes("Unauthorized")
        ) {
          errorMessage =
            "Session expired. Please refresh the page and try again.";
        } else if (
          error.message.includes("409") ||
          error.message.includes("already exists")
        ) {
          errorMessage =
            "Product code or barcode already exists. Please use a different product code.";
        } else if (
          error.message.includes("400") ||
          error.message.includes("Bad Request")
        ) {
          errorMessage =
            "Invalid product data. Please check all required fields.";
        } else if (error.message.includes("Failed to create product")) {
          errorMessage =
            "Failed to create product. Please check your internet connection and try again.";
        }
      }

      // Show user-friendly error message
      alert(errorMessage);
    } finally {
      setIsGeneratingBarcode((prev) => ({ ...prev, [rowIndex]: false }));
    }
  };

  const columns = [
    { key: "itemName", label: "Item name *", required: true, width: 200 },
    { key: "itemCode", label: "Item code", required: false, width: 120 },
    { key: "barcode", label: "Barcode *", required: true, width: 150 },
    { key: "hsnCode", label: "HSN code", required: false, width: 100 },
    { key: "unit", label: "Unit *", required: true, width: 100 },
    { key: "quantity", label: "QTY *", required: true, width: 80 },
    { key: "freeQuantity", label: "Free QTY", required: false, width: 100 },
    { key: "minQuantity", label: "Min QTY", required: false, width: 100 },
    { key: "rate", label: "Rate *", required: true, width: 100 },
    { key: "pRate", label: "P.Rate *", required: true, width: 100 },
    {
      key: "discountAmount",
      label: "Discount amount",
      required: false,
      width: 150,
    },
    {
      key: "discountPercent",
      label: "Discount %",
      required: false,
      width: 120,
    },
    { key: "adjustment", label: "Adjustment", required: false, width: 120 },
    {
      key: "rateAfterDiscAdj",
      label: "Rate After Disc & adj",
      required: false,
      width: 180,
    },
    { key: "taxPercent", label: "Tax % *", required: true, width: 90 },
    { key: "taxAmount", label: "Tax amount", required: false, width: 120 },
    { key: "estimatePercent", label: "Margin % *", required: true, width: 90 },
    {
      key: "estimateAmount",
      label: "Rate After Margin",
      required: false,
      width: 150,
    },
    {
      key: "purchaseCost",
      label: "Purchase Cost",
      required: false,
      width: 130,
    },
    { key: "billedCost", label: "Billed Cost *", required: true, width: 120 },
    { key: "mrp", label: "MRP", required: false, width: 100 },
    { key: "salePrice", label: "Sale price *", required: true, width: 110 },
    { key: "pRateProfit", label: "P.Rate Profit", required: false, width: 130 },
    {
      key: "profitAmount",
      label: "Profit amount",
      required: false,
      width: 130,
    },
    {
      key: "purchaseAmount",
      label: "Purchase amount *",
      required: true,
      width: 150,
    },
    {
      key: "billedAmount",
      label: "Billed amount",
      required: false,
      width: 130,
    },
    { key: "saleAmount", label: "Sale amount *", required: true, width: 130 },
    { key: "batch", label: "Batch", required: false, width: 120 },
    {
      key: "manufactureDate",
      label: "Manufacture date",
      required: false,
      width: 160,
    },
    { key: "expiryDate", label: "Expiry date", required: false, width: 140 },
    { key: "category", label: "Category", required: false, width: 120 },
    { key: "action", label: "Action", required: false, width: 80 },
  ];

  // Helper to convert column key to backend setting key (e.g., "itemName" -> "showItemName")
  const toSettingKey = (key: string): string => {
    const capitalized = key.charAt(0).toUpperCase() + key.slice(1);
    return `show${capitalized}`;
  };

  // Filter columns based on columnVisibility settings
  const visibleColumns = columns.filter(col => {
    // Always show action column
    if (col.key === 'action') return true;

    // If no settings provided, show all columns
    if (!columnVisibility) return true;

    // First try the direct key (e.g., "itemName")
    if (columnVisibility[col.key] !== undefined) {
      return columnVisibility[col.key];
    }

    // Fallback to the setting key for this column (e.g., "showItemName")
    const settingKey = toSettingKey(col.key);

    // If setting doesn't exist, show the column by default
    if (columnVisibility[settingKey] === undefined) return true;

    // Show column based on setting value
    return columnVisibility[settingKey];
  });

  const renderCell = (
    item: PurchaseItem,
    column: (typeof columns)[0],
    rowIndex: number
  ) => {
    const baseInputClass =
      "w-full bg-transparent outline-none text-sm leading-[18px] text-[#1E293B] placeholder:text-[#94A3B8] px-2 text-center";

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
                isEditingRow[rowIndex]
                  ? searchQuery[rowIndex] || ""
                  : item.itemName || ""
              }
              onChange={(e) => {
                const query = e.target.value;
                setIsEditingRow((prev) => ({ ...prev, [rowIndex]: true }));
                setSearchQuery((prev) => ({ ...prev, [rowIndex]: query }));

                // If user clears the field, also clear the item name
                if (!query) {
                  handleFieldChange(rowIndex, "itemName", "");
                  handleFieldChange(rowIndex, "productId", "");
                  handleFieldChange(rowIndex, "productCode", "");
                }

                // Show dropdown when user types
                if (query.length >= 2) {
                  setShowDropdown((prev) => ({ ...prev, [rowIndex]: true }));
                } else {
                  setShowDropdown((prev) => ({ ...prev, [rowIndex]: false }));
                }
              }}
              onFocus={() => {
                // When focusing, enter edit mode
                setIsEditingRow((prev) => ({ ...prev, [rowIndex]: true }));

                // If there's no search query but there's an item name, populate search query with it
                if (!searchQuery[rowIndex] && item.itemName) {
                  setSearchQuery((prev) => ({
                    ...prev,
                    [rowIndex]: item.itemName,
                  }));
                }

                // Show dropdown if search query is valid
                if (
                  searchQuery[rowIndex] &&
                  searchQuery[rowIndex].length >= 2
                ) {
                  setShowDropdown((prev) => ({ ...prev, [rowIndex]: true }));
                }
              }}
              onBlur={() => {
                // Exit edit mode when clicking outside
                setTimeout(() => {
                  setIsEditingRow((prev) => ({ ...prev, [rowIndex]: false }));
                  // Clear search query if we have a valid item name
                  if (item.itemName && !showDropdown[rowIndex]) {
                    setSearchQuery((prev) => {
                      const newQuery = { ...prev };
                      delete newQuery[rowIndex];
                      return newQuery;
                    });
                  }
                }, 200);
              }}
              disabled={disabled}
              className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
              placeholder="Search item..."
            />
            {(showDropdown[rowIndex] || isSearching[rowIndex]) && rect && (
              <div
                className="fixed w-[300px] bg-white border border-[#94A3B8]/20 rounded-lg shadow-lg max-h-60 overflow-y-auto z-[9999]"
                style={{
                  top: `${rect.bottom + 4}px`,
                  left: `${rect.left}px`,
                }}
                onMouseDown={(e) => e.stopPropagation()}
              >
                {isSearching[rowIndex] ? (
                  <div className="px-4 py-3 text-[#94A3B8] text-sm">
                    Searching...
                  </div>
                ) : searchQuery[rowIndex] &&
                  searchQuery[rowIndex].length >= 2 ? (
                  // If we have a search query with 2+ chars, show results or "no results" message
                  <div className="flex flex-col">
                    {searchResults[rowIndex] &&
                      searchResults[rowIndex].length > 0 ? (
                      <>
                        {searchResults[rowIndex].map((product) => (
                          <div
                            key={product.id}
                            className="px-4 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)]"
                            onClick={() => {
                              handleProductSelect(rowIndex, product);
                              setShowDropdown((prev) => ({
                                ...prev,
                                [rowIndex]: false,
                              }));
                              setSearchQuery((prev) => ({
                                ...prev,
                                [rowIndex]: "",
                              }));
                            }}
                          >
                            <div className="flex flex-col gap-1">
                              <span className="text-sm font-medium text-[#1E293B]">
                                {product.itemName}
                              </span>
                              <div className="flex gap-2 text-xs text-[#64748B]">
                                <span>Code: {product.productCode}</span>
                                {product.barcode && (
                                  <>
                                    <span>•</span>
                                    <span>Barcode: {product.barcode}</span>
                                  </>
                                )}
                              </div>
                              <div className="flex gap-2 text-xs text-[#64748B]">
                                <span>
                                  Price: ₹
                                  {parseFloat(product.purchasePrice).toFixed(2)}
                                </span>
                                {product.stocks?.[0] && (
                                  <>
                                    <span>•</span>
                                    <span>
                                      Stock:{" "}
                                      {parseFloat(
                                        product.stocks[0].availableQuantity
                                      ).toFixed(2)}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="px-4 py-2 text-sm font-medium text-[#4F46E5] hover:bg-[rgba(79,70,229,0.08)] border-t border-[rgba(148,163,184,0.1)] transition-colors w-full text-left"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCreateNewProduct(
                              rowIndex,
                              searchQuery[rowIndex]
                            );
                            setShowDropdown((prev) => ({
                              ...prev,
                              [rowIndex]: false,
                            }));
                          }}
                          onMouseDown={(e) => e.stopPropagation()}
                        >
                          + Add new item: {'"'}
                          {searchQuery[rowIndex]}
                          {'"'}
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="px-4 py-3 text-[#94A3B8] text-sm">
                          No products found
                        </div>
                        <button
                          type="button"
                          className="px-4 py-2 text-sm font-medium text-[#4F46E5] hover:bg-[rgba(79,70,229,0.08)] border-t border-[rgba(148,163,184,0.1)] transition-colors w-full text-left"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCreateNewProduct(
                              rowIndex,
                              searchQuery[rowIndex]
                            );
                            setShowDropdown((prev) => ({
                              ...prev,
                              [rowIndex]: false,
                            }));
                          }}
                          onMouseDown={(e) => e.stopPropagation()}
                        >
                          + Add new item
                        </button>
                      </>
                    )}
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
              handleFieldChange(rowIndex, "productCode", e.target.value)
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="Code"
          />
        );
      case "barcode":
        // Show Generate button if barcode is empty and item has a name (new product)
        // Only show for items that don't have a real productId (new products)
        const isNewProduct =
          !item.productId ||
          item.productId.startsWith("TEMP-") ||
          item.isNewProduct;
        const hasItemName = item.itemName && item.itemName.trim() !== "";

        if (
          (!item.barcode || item.barcode.trim() === "") &&
          isNewProduct &&
          hasItemName
        ) {
          return (
            <button
              type="button"
              onClick={() => handleGenerateBarcode(rowIndex)}
              disabled={isGeneratingBarcode[rowIndex] || disabled}
              className="w-full px-3 py-1.5 text-sm font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGeneratingBarcode[rowIndex] ? "Generating..." : "Generate"}
            </button>
          );
        }

        // Show print icon if barcode exists
        if (item.barcode && item.barcode.trim() !== "") {
          return (
            <div className="relative w-full flex items-center">
              <input
                type="text"
                value={item.barcode}
                className={baseInputClass}
                placeholder="Barcode"
                disabled
              />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  // Validate quantity before opening popup
                  if ((item.quantity || 0) <= 0) {
                    alert("Quantity must be greater than 0 to print barcodes.");
                    return;
                  }
                  setQuantityPopupItem(item);
                }}
                className="absolute right-2 p-1 text-[#4F46E5] hover:bg-[#4F46E5]/10 rounded transition-colors"
                title="Print Barcode"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="6 9 6 2 18 2 18 9"></polyline>
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                  <rect x="6" y="14" width="12" height="8"></rect>
                </svg>
              </button>
            </div>
          );
        }
        return (
          <input
            type="text"
            value={item.barcode || ""}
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
              handleFieldChange(rowIndex, "hsnCode", e.target.value)
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="HSN"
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
              className={`bg-transparent rounded-lg px-2 flex items-center justify-center relative ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} gap-1`}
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

            {unitDropdownOpen[rowIndex] && unitRect && (
              <div
                className="fixed bg-white rounded-lg shadow-lg border border-[rgba(148,163,184,0.3)] overflow-hidden z-[9999]"
                style={{
                  width: "80px",
                  top: `${unitRect.bottom + window.scrollY + 4}px`,
                  left: `${unitRect.left + window.scrollX}px`,
                }}
              >
                {["NOS", "MTR", "LTR", "KGS", "PCS"].map((unit) => (
                  <div
                    key={unit}
                    className="px-3 py-2 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors"
                    onClick={() => {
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

                handleFieldChange(rowIndex, "quantity", newQuantity);
              } else {
                // For non-decimal units, only allow integers
                // Remove any non-digit characters
                const integerValue = rawValue.replace(/[^\d]/g, "");
                const newQuantity = integerValue === "" ? 0 : parseInt(integerValue, 10);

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
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="0"
            inputMode={allowsDecimal ? "decimal" : "numeric"}
          />
        );
      case "freeQuantity":
        return (
          <input
            type="text"
            value={item.freeQuantity}
            onChange={(e) =>
              handleFieldChange(
                rowIndex,
                "freeQuantity",
                parseFloat(e.target.value) || 0
              )
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="0"
          />
        );
      case "minQuantity":
        return (
          <input
            type="text"
            value={item.minQuantity || 0}
            onChange={(e) =>
              handleFieldChange(
                rowIndex,
                "minQuantity",
                parseFloat(e.target.value) || 0
              )
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="0"
          />
        );
      case "rate": {
        const isFocused = focusedRateField[rowIndex];
        const rawRate = item.rate || 0;

        // Use stored input value if focused, otherwise show formatted value
        const displayValue = isFocused
          ? rateInputValue[rowIndex] !== undefined
            ? rateInputValue[rowIndex]
            : rawRate === 0
              ? ""
              : String(rawRate)
          : Number(rawRate).toFixed(2);

        return (
          <input
            type="text"
            value={displayValue}
            onChange={(e) => {
              let inputValue = e.target.value;

              // Only allow numbers and a single decimal point
              // Remove any characters that are not digits or decimal point
              inputValue = inputValue.replace(/[^\d.]/g, "");

              // Ensure only one decimal point
              const parts = inputValue.split(".");
              if (parts.length > 2) {
                inputValue = parts[0] + "." + parts.slice(1).join("");
              }

              // Store the raw string value while typing
              setRateInputValue((prev) => ({
                ...prev,
                [rowIndex]: inputValue,
              }));

              // Only update the actual rate if it's a valid number
              const parsedValue = parseFloat(inputValue);
              if (!isNaN(parsedValue)) {
                handleFieldChange(rowIndex, "rate", parsedValue);
              } else if (inputValue === "" || inputValue === ".") {
                // Allow empty or just decimal point while typing
                handleFieldChange(rowIndex, "rate", 0);
              }
            }}
            onFocus={() => {
              setFocusedRateField((prev) => ({ ...prev, [rowIndex]: true }));
              // Initialize with current value as string
              const currentValue = rawRate === 0 ? "" : String(rawRate);
              setRateInputValue((prev) => ({
                ...prev,
                [rowIndex]: currentValue,
              }));
            }}
            onBlur={() => {
              setFocusedRateField((prev) => ({ ...prev, [rowIndex]: false }));
              // Parse final value and ensure it's a valid number
              const inputValue = rateInputValue[rowIndex] || "";
              const finalValue = parseFloat(inputValue) || 0;
              handleFieldChange(rowIndex, "rate", finalValue);
              // Clear the stored input value
              setRateInputValue((prev) => {
                const updated = { ...prev };
                delete updated[rowIndex];
                return updated;
              });
            }}
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="0.00"
          />
        );
      }
      case "pRate": {
        const formattedPRate = Number(item.pRate ?? item.rate ?? 0).toFixed(2);
        return (
          <input
            type="text"
            value={formattedPRate}
            className={baseInputClass}
            placeholder="0.00"
            disabled
          />
        );
      }
      case "discountAmount":
        return (
          <input
            type="text"
            value={item.discountAmount}
            onChange={(e) =>
              handleFieldChange(
                rowIndex,
                "discountAmount",
                parseFloat(e.target.value) || 0
              )
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="0.00"
          />
        );
      case "discountPercent":
        return (
          <input
            type="text"
            value={item.discountPercent}
            onChange={(e) =>
              handleFieldChange(
                rowIndex,
                "discountPercent",
                parseFloat(e.target.value) || 0
              )
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="0%"
          />
        );
      case "adjustment":
        return (
          <input
            type="text"
            value={item.adjustment}
            onChange={(e) =>
              handleFieldChange(
                rowIndex,
                "adjustment",
                parseFloat(e.target.value) || 0
              )
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="0.00"
          />
        );
      case "rateAfterDiscAdj": {
        const formattedRateAdj = Number(item.rateAfterDiscAdj || 0).toFixed(2);
        return (
          <input
            type="text"
            value={formattedRateAdj}
            className={baseInputClass}
            placeholder="0.00"
            disabled
          />
        );
      }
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
              className={`bg-transparent rounded-lg px-2 flex items-center justify-center relative ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} gap-1`}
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

            {taxDropdownOpen[rowIndex] && taxRect && (
              <div
                className="fixed bg-white rounded-lg shadow-lg border border-[rgba(148,163,184,0.3)] overflow-hidden z-[9999]"
                style={{
                  width: "100px",
                  top: `${taxRect.bottom + window.scrollY + 4}px`,
                  left: `${taxRect.left + window.scrollX}px`,
                }}
              >
                {taxOptions.map((tax) => (
                  <div
                    key={tax}
                    className="px-3 py-2 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors"
                    onClick={() => {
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
      case "taxAmount":
        // Display the per-unit tax amount (not multiplied by quantity)
        // Prefer item.taxAmount if calculated by parent (which includes global adjustments), otherwise recalculate
        const totalTaxAmount = item.taxAmount ?? calculateTaxAmount(item, isTaxInclusive);
        const quantity = item.quantity || 0;
        const perUnitTaxAmount = quantity > 0 ? totalTaxAmount / quantity : 0;
        return (
          <input
            type="text"
            value={perUnitTaxAmount || 0}
            onChange={(e) => {
              // User enters per-unit tax amount, but handleFieldChange expects total tax amount
              const perUnitValue = parseFloat(e.target.value) || 0;
              const totalTaxValue = perUnitValue * quantity;
              handleFieldChange(rowIndex, "taxAmount", totalTaxValue);
            }}
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="0.00"
          />
        );
      case "estimatePercent":
        const estRef = estDropdownRefs.current[rowIndex];
        const estRect = estRef?.getBoundingClientRect();
        const estOptions = [20, 30, 65, 70, 75];
        const isCustomEst = !estOptions.includes(item.estimatePercent);

        return (
          <div
            className="relative w-full flex justify-center"
            ref={(el) => {
              if (el) estDropdownRefs.current[rowIndex] = el;
            }}
          >
            <div
              className={`bg-transparent rounded-lg px-2 flex items-center justify-center relative ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} gap-1`}
              onClick={() => {
                if (disabled) return;
                setEstDropdownOpen((prev) => ({
                  ...prev,
                  [rowIndex]: !prev[rowIndex],
                }));
              }}
            >
              <span className="text-[#1E293B] text-sm leading-[18px]">
                {item.estimatePercent || 0}%
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                className="text-[#64748B]"
                style={{
                  transform: estDropdownOpen[rowIndex]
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

            {estDropdownOpen[rowIndex] && estRect && (
              <div
                className="fixed bg-white rounded-lg shadow-lg border border-[rgba(148,163,184,0.3)] overflow-hidden z-[9999]"
                style={{
                  width: "100px",
                  top: `${estRect.bottom + window.scrollY + 4}px`,
                  left: `${estRect.left + window.scrollX}px`,
                }}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                {estOptions.map((est) => (
                  <div
                    key={est}
                    className="px-3 py-2 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors"
                    onClick={() => {
                      handleFieldChange(rowIndex, "estimatePercent", est);
                      setEstDropdownOpen((prev) => ({
                        ...prev,
                        [rowIndex]: false,
                      }));
                      // Clear custom input state when selecting predefined option
                      setCustomEstInput((prev) => {
                        const newState = { ...prev };
                        delete newState[rowIndex];
                        return newState;
                      });
                    }}
                  >
                    <span className="text-[#1E293B] text-sm leading-[18px] block text-center">
                      {est}%
                    </span>
                  </div>
                ))}
                <div
                  className="px-3 py-2 hover:bg-[rgba(217,217,217,0.16)] transition-colors border-t border-[rgba(148,163,184,0.2)]"
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <input
                    type="text"
                    placeholder="Custom"
                    value={
                      customEstInput[rowIndex] !== undefined
                        ? customEstInput[rowIndex]
                        : isCustomEst
                          ? String(item.estimatePercent)
                          : ""
                    }
                    onChange={(e) => {
                      const inputValue = e.target.value;
                      setCustomEstInput((prev) => ({
                        ...prev,
                        [rowIndex]: inputValue,
                      }));
                    }}
                    onBlur={(e) => {
                      const inputValue = (
                        e.target as HTMLInputElement
                      ).value.trim();
                      if (inputValue !== "") {
                        const value = parseFloat(inputValue);
                        if (!isNaN(value) && value >= 0) {
                          handleFieldChange(rowIndex, "estimatePercent", value);
                        }
                      }
                      // Clear local state after blur
                      setTimeout(() => {
                        setCustomEstInput((prev) => {
                          const newState = { ...prev };
                          delete newState[rowIndex];
                          return newState;
                        });
                      }, 100);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        e.stopPropagation();
                        const inputValue = (
                          e.target as HTMLInputElement
                        ).value.trim();
                        if (inputValue !== "") {
                          const value = parseFloat(inputValue);
                          if (!isNaN(value) && value >= 0) {
                            handleFieldChange(
                              rowIndex,
                              "estimatePercent",
                              value
                            );
                            setEstDropdownOpen((prev) => ({
                              ...prev,
                              [rowIndex]: false,
                            }));
                            // Clear local state
                            setCustomEstInput((prev) => {
                              const newState = { ...prev };
                              delete newState[rowIndex];
                              return newState;
                            });
                          }
                        }
                        e.currentTarget.blur();
                      } else if (e.key === "Escape") {
                        e.preventDefault();
                        e.stopPropagation();
                        setEstDropdownOpen((prev) => ({
                          ...prev,
                          [rowIndex]: false,
                        }));
                        setCustomEstInput((prev) => {
                          const newState = { ...prev };
                          delete newState[rowIndex];
                          return newState;
                        });
                      }
                    }}
                    onFocus={(e) => {
                      e.stopPropagation();
                      // Initialize local state with current value if custom
                      if (customEstInput[rowIndex] === undefined) {
                        setCustomEstInput((prev) => ({
                          ...prev,
                          [rowIndex]: String(item.estimatePercent || ""),
                        }));
                      }
                    }}
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    className="w-full text-[#1E293B] text-sm leading-[18px] text-center outline-none border border-[rgba(148,163,184,0.3)] rounded px-2 py-1"
                    autoFocus={false}
                  />
                </div>
              </div>
            )}
          </div>
        );
      case "estimateAmount":
        return (
          <input
            type="text"
            value={item.estimateAmount || 0}
            onChange={(e) =>
              handleFieldChange(
                rowIndex,
                "estimateAmount",
                parseFloat(e.target.value) || 0
              )
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="0.00"
          />
        );
      case "purchaseCost":
        return (
          <input
            type="text"
            value={item.purchaseCost}
            onChange={(e) =>
              handleFieldChange(
                rowIndex,
                "purchaseCost",
                parseFloat(e.target.value) || 0
              )
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="0.00"
          />
        );
      case "billedCost":
        return (
          <input
            type="text"
            value={item.billedCost}
            className={baseInputClass}
            placeholder="0.00"
            disabled
          />
        );
      case "mrp":
        return (
          <input
            type="text"
            value={item.mrp}
            onChange={(e) =>
              handleFieldChange(
                rowIndex,
                "mrp",
                parseFloat(e.target.value) || 0
              )
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="0.00"
          />
        );
      case "salePrice": {
        const isFocused = focusedSalePriceField[rowIndex];
        const rawSalePrice = item.salePrice || 0;

        // Use stored input value if focused, otherwise show formatted value
        const displayValue = isFocused
          ? salePriceInputValue[rowIndex] !== undefined
            ? salePriceInputValue[rowIndex]
            : rawSalePrice === 0
              ? ""
              : String(rawSalePrice)
          : Number(rawSalePrice).toFixed(2);

        return (
          <input
            type="text"
            value={displayValue}
            onChange={(e) => {
              let inputValue = e.target.value;

              // Only allow numbers and a single decimal point
              // Remove any characters that are not digits or decimal point
              inputValue = inputValue.replace(/[^\d.]/g, "");

              // Ensure only one decimal point
              const parts = inputValue.split(".");
              if (parts.length > 2) {
                inputValue = parts[0] + "." + parts.slice(1).join("");
              }

              // Store the raw string value while typing
              setSalePriceInputValue((prev) => ({
                ...prev,
                [rowIndex]: inputValue,
              }));

              // Only update the actual salePrice if it's a valid number
              const parsedValue = parseFloat(inputValue);
              if (!isNaN(parsedValue)) {
                handleFieldChange(rowIndex, "salePrice", parsedValue);
              } else if (inputValue === "" || inputValue === ".") {
                // Allow empty or just decimal point while typing
                handleFieldChange(rowIndex, "salePrice", 0);
              }
            }}
            onFocus={() => {
              setFocusedSalePriceField((prev) => ({
                ...prev,
                [rowIndex]: true,
              }));
              // Initialize with current value as string
              const currentValue =
                rawSalePrice === 0 ? "" : String(rawSalePrice);
              setSalePriceInputValue((prev) => ({
                ...prev,
                [rowIndex]: currentValue,
              }));
            }}
            onBlur={() => {
              setFocusedSalePriceField((prev) => ({
                ...prev,
                [rowIndex]: false,
              }));
              // Parse final value and ensure it's a valid number
              const inputValue = salePriceInputValue[rowIndex] || "";
              const finalValue = parseFloat(inputValue) || 0;
              handleFieldChange(rowIndex, "salePrice", finalValue);
              // Clear the stored input value
              setSalePriceInputValue((prev) => {
                const updated = { ...prev };
                delete updated[rowIndex];
                return updated;
              });
            }}
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="0.00"
          />
        );
      }
      case "pRateProfit":
        return (
          <input
            type="text"
            value={item.pRateProfit || 0}
            className={baseInputClass}
            placeholder="0.00"
            disabled
          />
        );
      case "profitAmount":
        return (
          <input
            type="text"
            value={item.profitAmount || 0}
            className={baseInputClass}
            placeholder="0.00"
            disabled
          />
        );
      case "purchaseAmount":
        return (
          <input
            type="text"
            value={item.purchaseAmount || 0}
            className={baseInputClass}
            placeholder="0.00"
            disabled
          />
        );
      case "billedAmount":
        return (
          <input
            type="text"
            value={item.billedAmount || 0}
            className={baseInputClass}
            placeholder="0.00"
            disabled
          />
        );
      case "saleAmount":
        return (
          <input
            type="text"
            value={item.saleAmount || 0}
            className={baseInputClass}
            placeholder="0.00"
            disabled
          />
        );
      case "batch":
        return (
          <input
            type="text"
            value={item.batch || ""}
            onChange={(e) =>
              handleFieldChange(rowIndex, "batch", e.target.value)
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            placeholder="Batch"
          />
        );
      case "manufactureDate":
        return (
          <CustomDateInput
            value={item.manufactureDate || ""}
            onChange={(e) =>
              handleFieldChange(rowIndex, "manufactureDate", e.target.value)
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
          />
        );
      case "expiryDate":
        return (
          <CustomDateInput
            value={item.expiryDate || ""}
            onChange={(e) =>
              handleFieldChange(rowIndex, "expiryDate", e.target.value)
            }
            disabled={disabled}
            className={`${baseInputClass} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
          />
        );
      case "category":
        const categoryRef = categoryDropdownRefs.current[rowIndex];
        const categoryRect = categoryRef?.getBoundingClientRect();

        return (
          <div
            className="relative w-full flex justify-center"
            ref={(el) => {
              if (el) categoryDropdownRefs.current[rowIndex] = el;
            }}
          >
            <div
              className={`bg-transparent rounded-lg px-2 flex items-center justify-center relative ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} gap-1`}
              onClick={() => {
                if (disabled) return;
                setCategoryDropdownOpen((prev) => ({
                  ...prev,
                  [rowIndex]: !prev[rowIndex],
                }));
              }}
            >
              <span className="text-[#1E293B] text-sm leading-[18px] capitalize">
                {item.category || "general"}
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                className="text-[#64748B]"
                style={{
                  transform: categoryDropdownOpen[rowIndex]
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

            {categoryDropdownOpen[rowIndex] && categoryRect && (
              <div
                className="fixed bg-white rounded-lg shadow-lg border border-[rgba(148,163,184,0.3)] overflow-hidden z-[9999]"
                style={{
                  width: "120px",
                  top: `${categoryRect.bottom + window.scrollY + 4}px`,
                  left: `${categoryRect.left + window.scrollX}px`,
                }}
              >
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="px-3 py-2 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors"
                    onClick={() => {
                      handleFieldChange(
                        rowIndex,
                        "category",
                        cat.categoryName.toLowerCase()
                      );
                      setCategoryDropdownOpen((prev) => ({
                        ...prev,
                        [rowIndex]: false,
                      }));
                    }}
                  >
                    <span className="text-[#1E293B] text-sm leading-[18px] block text-center capitalize">
                      {cat.categoryName}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      case "action":
        const isLastRow = rowIndex === items.length - 1;
        return (
          <button
            onClick={() => handleDeleteRow(rowIndex)}
            disabled={isLastRow || disabled}
            className={`mx-auto flex items-center justify-center ${isLastRow
              ? "opacity-30 cursor-not-allowed"
              : "text-[#4F46E5] hover:text-[#4338CA]"
              }`}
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

                {visibleColumns.map((col, index) => (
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
                  key={rowIndex}
                  className="h-[51px] flex items-center border-t-[0.4px] border-[#94A3B8]"
                >
                  {/* S.No column */}
                  <div className="flex items-center justify-center h-full px-3 w-14">
                    <span className="text-[#1E293B] text-sm">
                      {rowIndex + 1}
                    </span>
                  </div>
                  <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />

                  {visibleColumns.map((col, colIndex) => (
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

      {/* Barcode Quantity Popup */}
      {quantityPopupItem && (
        <BarcodeQuantityPopup
          maxQuantity={quantityPopupItem.quantity || 0}
          onConfirm={(quantity) => {
            const itemToPrint = { ...quantityPopupItem, quantity: quantity };
            setQuantityPopupItem(null);
            setPreviewItem(itemToPrint);
          }}
          onCancel={() => setQuantityPopupItem(null)}
        />
      )}

      {/* Barcode Print Preview for Single Item */}
      {previewItem && (
        <BarcodePrintPreview
          items={[previewItem]}
          onClose={() => setPreviewItem(null)}
        />
      )}

      <ProductEditWarningModal
        open={warningModalOpen}
        onClose={() => setWarningModalOpen(false)}
        onUpdateSystem={handleUpdateSystem}
        onCreateNew={handleCreateNewProductFromEdit}
        productName={pendingEdit ? items[pendingEdit.rowIndex]?.itemName : ''}
      />
    </div>
  );
};

export const PurchaseItemsTable = React.memo(PurchaseItemsTableBase);
