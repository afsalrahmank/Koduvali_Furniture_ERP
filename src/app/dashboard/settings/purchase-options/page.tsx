"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import DashboardLayout from "../../components/DashboardLayout";
import DashboardHeader from "../../components/DashboardHeader";
import { SlidersHorizontal, Check, ArrowLeft, ArrowRight, Loader2, ChevronDown } from "lucide-react";
import Switcher1 from "@/components/Switcher1";
import { SketchPicker, ColorResult } from "react-color";
import { useAuthContext } from "@/context/AuthContext";

const cardBase = "w-full bg-white rounded-[20px] p-6 flex flex-col gap-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]";

const generalToggles = [
    {
        key: "purchaseTypes",
        title: "Purchase Types",
        description: "Description about the feature if needed",
    },
    {
        key: "salesPerson",
        title: "Sales Person Option",
        description: "Kindly turn on if you need a sales person field in the purchase.",
    },
    {
        key: "reference",
        title: "Reference Option",
        description: "Kindly turn on if you need a reference field in the purchase.",
    },
    {
        key: "taxInclusive",
        title: "Tax inclusive",
        description: "Turn on if the rate declared is not tax inclusive",
    },
    {
        key: "createReturn",
        title: "Create return",
        description: "Description to identify what is it",
    },
    {
        key: "purchaseNote",
        title: "Purchase Note",
        description: "Description to identify what is it",
    },
    {
        key: "dateChange",
        title: "Enable Date Change",
        description: "Allow changing the purchase date",
    },
    {
        key: "timeChange",
        title: "Enable Time Change",
        description: "Allow changing the purchase time",
    },
    {
        key: "unknownItem",
        title: "Enable Unknown Item",
        description: "Allow adding items not in the inventory",
    },
];

const taxToggles = [
    {
        key: "discountBefore",
        title: "Discount and Adjustment – Before Tax",
        description: "final price of each item after all adjustments and discounts.",
    },
    {
        key: "discountAfter",
        title: "Discount and Adjustment – After Tax",
        description: "final price of each item after all adjustments and discounts.",
    },
];

const bottomToggles = [
    {
        key: "freightAmount",
        title: "Freight amount",
        description: "if shipping charge is applicable and need that option to enter such enable this",
    },
    {
        key: "returnRef",
        title: "Return ref option",
        description: "final price of each item after all adjustments and discounts.",
    },
];

const initialPurchaseColumns = [
    { key: "itemName", label: "Item name", checked: true, disabled: true, info: true },
    { key: "itemCode", label: "Item code", checked: true, disabled: true, info: true },
    { key: "barcode", label: "Barcode", checked: true, info: true },
    { key: "hsnCode", label: "HSN Code", checked: true, info: true },
    { key: "unit", label: "Unit", checked: true, disabled: true, info: true },
    { key: "quantity", label: "Quantity", checked: true, disabled: true, info: true },
    { key: "freeQuantity", label: "Free QTY", checked: true, info: true },
    { key: "minQuantity", label: "Min QTY", checked: true, info: true },
    { key: "batch", label: "Batch", checked: true, info: true },
    { key: "subBatch", label: "Sub Batch", checked: true, info: true },
    { key: "manufactureDate", label: "Manuf. Date", checked: true, info: true },
    { key: "expiryDate", label: "Expiry Date", checked: true, info: true },
    { key: "category", label: "Category", checked: true, info: true },
    { key: "subCategory", label: "Sub Category", checked: true, info: true },
    { key: "rate", label: "Rate", checked: true, disabled: true, info: true },
    { key: "discountAmount", label: "Discount Amt", checked: true, info: true },
    { key: "discountPercent", label: "Discount %", checked: true, info: true },
    { key: "adjustment", label: "Adjustment", checked: true, info: true },
    { key: "rateAfterDiscountAdjustment", label: "Rate After Disc/Adj", checked: true, info: true },
    { key: "taxAmount", label: "Tax Amount", checked: true, info: true },
    { key: "estimatePercent", label: "Est. %", checked: true, info: true },
    { key: "estimateAmount", label: "Est. Amount", checked: true, info: true },
    { key: "purchaseCost", label: "Purchase Cost", checked: true, info: true },
    { key: "purchaseAmount", label: "Purchase Amount", checked: true, info: true },
    { key: "billedAmount", label: "Billed Amount", checked: true, info: true },
    { key: "saleAmount", label: "Sale Amount", checked: true, info: true },
    { key: "profitAmount", label: "Profit Amount", checked: true, info: true },
    { key: "totalAmount", label: "Total Amount", checked: true, disabled: true, info: true },
];

import {
    savePurchaseInvoiceSettings,
    getPurchaseSettings,
    PurchaseInvoiceSettingsRequest,
    PurchaseInvoiceSettingsApiResponse,
    PurchaseInvoiceItemColumnVisibility,
    mapApiToUi
} from "./services/purchaseSettingsApi";
import { getPurchaseListDateBasis, setPurchaseListDateBasis } from '@/lib/purchaseListPrefs';

// ... (existing helper functions if any, but `toPascalCase` might be needed inside component)

const purchaseTypes = ["Type 1", "Type 2", "Type 3", "Type 4", "Type 5", "Type 6"];
const templateIds = ["template1", "template2", "template3", "template4", "template5", "template6"];

export default function PurchaseOptionsPage() {
    const [states, setStates] = useState<Record<string, boolean>>(
        [...generalToggles, ...taxToggles, ...bottomToggles].reduce(
            (acc, curr) => ({ ...acc, [curr.key]: false }),
            {}
        )
    );

    const [showGstType, setShowGstType] = useState<boolean>(true);
    const [showGstPercent, setShowGstPercent] = useState<boolean>(true);
    const [gstType, setGstType] = useState<"state" | "central">("state");
    const [gstPercent, setGstPercent] = useState("18");
    const [estimatePercent, setEstimatePercent] = useState("0");
    const [purchaseColumns, setPurchaseColumns] = useState(initialPurchaseColumns);
    const [isSaving, setIsSaving] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const [purchaseTypeIndex, setPurchaseTypeIndex] = useState(0);

    // Primary Color State
    const [hexCode, setHexCode] = useState("#4F46E5");
    const [showColorPicker, setShowColorPicker] = useState(false);
    const colorPickerRef = useRef<HTMLDivElement | null>(null);
    const colorPalette = [
        "#FF383C", "#FF8D28", "#FFCC00", "#34C759", "#00C3D0", "#00C0E8",
        "#0088FF", "#6155F5", "#FF2D55", "#AC7F5E", "#000000", "#D9D9D9",
    ];

    const handleColorChange = (color: ColorResult) => {
        setPrimaryColor(color.hex);
        setHexCode(color.hex);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (colorPickerRef.current && !colorPickerRef.current.contains(event.target as Node)) {
                setShowColorPicker(false);
            }
        };

        if (showColorPicker) {
            document.addEventListener("mousedown", handleClickOutside);
        } else {
            document.removeEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [showColorPicker]);

    // Before Tax Sub-toggles
    const [enableBeforeTaxDiscount1, setEnableBeforeTaxDiscount1] = useState(false);
    const [enableBeforeTaxDiscount2, setEnableBeforeTaxDiscount2] = useState(false);
    const [enableBeforeTaxAdjustment, setEnableBeforeTaxAdjustment] = useState(false);
    const [enableBeforeTaxAddition, setEnableBeforeTaxAddition] = useState(false);

    // After Tax Sub-toggles
    const [enableAfterTaxDiscount1, setEnableAfterTaxDiscount1] = useState(false);
    const [enableAfterTaxDiscount2, setEnableAfterTaxDiscount2] = useState(false);
    const [enableAfterTaxAdjustment, setEnableAfterTaxAdjustment] = useState(false);
    const [enableAfterTaxAddition, setEnableAfterTaxAddition] = useState(false);

    // Format Modal State
    const [showFormatModal, setShowFormatModal] = useState(false);
    const [formatMode, setFormatMode] = useState<"manual" | "auto">("auto");
    const [formatPrefix, setFormatPrefix] = useState("");
    const [formatStart, setFormatStart] = useState("1");
    const [formatMinDigits, setFormatMinDigits] = useState("4");
    const [formatSuffix, setFormatSuffix] = useState("");


    // Design State
    const selectedTemplate = templateIds[purchaseTypeIndex] || "template1";
    const [primaryColor, setPrimaryColor] = useState("#4F46E5");
    const [paperType, setPaperType] = useState<"regular" | "thermal">("regular");
    const [extraSpaceTop, setExtraSpaceTop] = useState(0);
    const [endingNote, setEndingNote] = useState("");

    // Company Information State
    const [companyName, setCompanyName] = useState("");
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [companyAddress, setCompanyAddress] = useState("");
    const [companyPhone, setCompanyPhone] = useState("");
    const [companyEmail, setCompanyEmail] = useState("");
    const [companyGstin, setCompanyGstin] = useState("");

    const [printSettings, setPrintSettings] = useState({
        companyName: true,
        companyLogo: true,
        companyAddress: true,
        companyPhone: true,
        companyEmail: true,
        companyGstin: true,
        showGstPercent: true,
        showGstType: true
    });

    const [customTypeNames, setCustomTypeNames] = useState<Record<string, string>>({
        type1: "Type 1",
        type2: "Type 2",
        type3: "Type 3",
        type4: "Type 4",
        type5: "Type 5",
    });
    const [defaultTypeId, setDefaultTypeId] = useState("type1");

    // Purchase Payment Methods
    const [purchaseUPI, setPurchaseUPI] = useState(true);
    const [purchaseCard, setPurchaseCard] = useState(true);
    const [purchaseCash, setPurchaseCash] = useState(true);
    const [purchaseCheque, setPurchaseCheque] = useState(true);
    const [purchaseBNPL, setPurchaseBNPL] = useState(true);
    const [purchaseCustomMethods, setPurchaseCustomMethods] = useState<string[]>([]);

    // Sales Payment Methods
    const [salesUPI, setSalesUPI] = useState(true);
    const [salesCard, setSalesCard] = useState(true);
    const [salesCash, setSalesCash] = useState(true);
    const [salesCheque, setSalesCheque] = useState(true);
    const [salesBNPL, setSalesBNPL] = useState(true);
    const [salesCustomMethods, setSalesCustomMethods] = useState<string[]>([]);

    const { isInitialized } = useAuthContext();

    useEffect(() => {
        if (!isInitialized) return;

        const fetchSettings = async () => {
            try {
                setIsLoading(true);
                const response = await getPurchaseSettings();

                if (!response.data) {
                    setIsLoading(false);
                    return;
                }

                // Map API response to UI settings using the helper
                const settings = mapApiToUi(response.data as PurchaseInvoiceSettingsApiResponse);

                // Map API response to local state
                setStates({
                    purchaseTypes: settings.purchaseInvoiceEnableType,
                    salesPerson: settings.purchaseInvoiceEnableSalesman,
                    reference: settings.purchaseInvoiceEnableReference,
                    taxInclusive: settings.purchaseInvoiceTaxInclusive,
                    createReturn: settings.purchaseInvoiceEnableReturnOption,
                    purchaseNote: settings.purchaseInvoiceEnablePurchaseNote,
                    discountBefore: settings.purchaseInvoiceShowBeforeTax,
                    discountAfter: settings.purchaseInvoiceShowAfterTax,
                    freightAmount: settings.purchaseInvoiceEnableFreightAmount,
                    returnRef: settings.purchaseInvoiceEnableReturnRef,
                    dateChange: settings.purchaseInvoiceEnableDateChange,
                    timeChange: settings.purchaseInvoiceEnableTimeChange,
                    unknownItem: settings.purchaseInvoiceEnableUnknownItem,
                });

                // Map Sub-toggles - Before Tax
                setEnableBeforeTaxDiscount1(settings.purchaseInvoiceEnableBeforeTaxDiscount1 ?? false);
                setEnableBeforeTaxDiscount2(settings.purchaseInvoiceEnableBeforeTaxDiscount2 ?? false);
                setEnableBeforeTaxAdjustment(settings.purchaseInvoiceEnableBeforeTaxAdjustment ?? false);
                setEnableBeforeTaxAddition(settings.purchaseInvoiceEnableBeforeTaxAddition ?? false);

                // Map Sub-toggles - After Tax
                setEnableAfterTaxDiscount1(settings.purchaseInvoiceEnableAfterTaxDiscount1 ?? false);
                setEnableAfterTaxDiscount2(settings.purchaseInvoiceEnableAfterTaxDiscount2 ?? false);
                setEnableAfterTaxAdjustment(settings.purchaseInvoiceEnableAfterTaxAdjustment ?? false);
                setEnableAfterTaxAddition(settings.purchaseInvoiceEnableAfterTaxAddition ?? false);

                setShowGstType(settings.purchaseInvoiceShowGstType);
                setShowGstPercent(settings.purchaseInvoiceShowGstPercent);
                setGstType(settings.purchaseInvoiceGstType);
                setGstPercent(settings.purchaseInvoiceGstPercent.toString());
                setEstimatePercent(settings.purchaseInvoiceEstimatePercent.toString());

                // Map custom type names and default type
                if (settings.purchaseInvoiceCustomTypeNames) {
                    setCustomTypeNames(settings.purchaseInvoiceCustomTypeNames);
                }
                if (settings.purchaseInvoiceDefaultType) {
                    setDefaultTypeId(settings.purchaseInvoiceDefaultType);
                }

                // Map Item Column Visibility and Order
                if (settings.purchaseInvoiceItemColumnVisibility) {
                    const { columnVisibility } = settings.purchaseInvoiceItemColumnVisibility;

                    if (columnVisibility) {
                        setPurchaseColumns(prev => prev.map(col => {
                            const isVisible = columnVisibility[col.key];
                            if (isVisible !== undefined && !col.disabled) {
                                return { ...col, checked: isVisible };
                            }
                            return col;
                        }));
                    }

                    // Note: If we had a mechanism to reorder columns in UI, 
                    // we would use columnOrder here.
                }

                // Map Design and Print Settings
                if (settings.purchaseInvoiceTemplate) {
                    const templateIndex = templateIds.indexOf(settings.purchaseInvoiceTemplate);
                    if (templateIndex !== -1) setPurchaseTypeIndex(templateIndex);
                }
                if (settings.purchaseInvoicePrimaryColor) {
                    setPrimaryColor(settings.purchaseInvoicePrimaryColor);
                }
                if (settings.purchaseInvoicePaperType) {
                    setPaperType(settings.purchaseInvoicePaperType as "regular" | "thermal");
                }
                if (settings.purchaseInvoiceExtraSpaceTop !== undefined) {
                    setExtraSpaceTop(settings.purchaseInvoiceExtraSpaceTop);
                }

                // Map Purchase Payment Methods
                if (settings.purchaseInvoicePaymentMethodEnableUPI !== undefined) setPurchaseUPI(settings.purchaseInvoicePaymentMethodEnableUPI);
                if (settings.purchaseInvoicePaymentMethodEnableCard !== undefined) setPurchaseCard(settings.purchaseInvoicePaymentMethodEnableCard);
                if (settings.purchaseInvoicePaymentMethodEnableCash !== undefined) setPurchaseCash(settings.purchaseInvoicePaymentMethodEnableCash);
                if (settings.purchaseInvoicePaymentMethodEnableCheque !== undefined) setPurchaseCheque(settings.purchaseInvoicePaymentMethodEnableCheque);
                if (settings.purchaseInvoicePaymentMethodEnableBNPL !== undefined) setPurchaseBNPL(settings.purchaseInvoicePaymentMethodEnableBNPL);
                if (settings.purchaseInvoicePaymentMethodCustomMethods) setPurchaseCustomMethods(settings.purchaseInvoicePaymentMethodCustomMethods);

                // Map Sales Payment Methods
                if (settings.salesOrderPaymentMethodEnableUPI !== undefined) setSalesUPI(settings.salesOrderPaymentMethodEnableUPI);
                if (settings.salesOrderPaymentMethodEnableCard !== undefined) setSalesCard(settings.salesOrderPaymentMethodEnableCard);
                if (settings.salesOrderPaymentMethodEnableCash !== undefined) setSalesCash(settings.salesOrderPaymentMethodEnableCash);
                if (settings.salesOrderPaymentMethodEnableCheque !== undefined) setSalesCheque(settings.salesOrderPaymentMethodEnableCheque);
                if (settings.salesOrderPaymentMethodEnableBNPL !== undefined) setSalesBNPL(settings.salesOrderPaymentMethodEnableBNPL);
                if (settings.salesOrderPaymentMethodCustomMethods) setSalesCustomMethods(settings.salesOrderPaymentMethodCustomMethods);

                if (settings.purchaseInvoiceEndingNote) {
                    setEndingNote(settings.purchaseInvoiceEndingNote);
                }

                // Map Company Information
                if (settings.purchaseInvoicePrintCompanyName) {
                    setCompanyName(settings.purchaseInvoicePrintCompanyName);
                }
                if (settings.purchaseInvoiceShowCompanyName !== undefined) {
                    setPrintSettings(prev => ({ ...prev, companyName: settings.purchaseInvoiceShowCompanyName || false }));
                }
                if (settings.purchaseInvoicePrintCompanyLogo) {
                    setLogoPreview(settings.purchaseInvoicePrintCompanyLogo);
                    setPrintSettings(prev => ({ ...prev, companyLogo: true }));
                }
                if (settings.purchaseInvoiceShowCompanyLogo !== undefined) {
                    setPrintSettings(prev => ({ ...prev, companyLogo: settings.purchaseInvoiceShowCompanyLogo || false }));
                }
                if (settings.purchaseInvoicePrintCompanyAddress) {
                    setCompanyAddress(settings.purchaseInvoicePrintCompanyAddress);
                    setPrintSettings(prev => ({ ...prev, companyAddress: true }));
                }
                if (settings.purchaseInvoiceShowCompanyAddress !== undefined) {
                    setPrintSettings(prev => ({ ...prev, companyAddress: settings.purchaseInvoiceShowCompanyAddress || false }));
                }
                if (settings.purchaseInvoicePrintCompanyPhone) {
                    setCompanyPhone(settings.purchaseInvoicePrintCompanyPhone);
                    setPrintSettings(prev => ({ ...prev, companyPhone: true }));
                }
                if (settings.purchaseInvoiceShowCompanyPhone !== undefined) {
                    setPrintSettings(prev => ({ ...prev, companyPhone: settings.purchaseInvoiceShowCompanyPhone || false }));
                }
                if (settings.purchaseInvoicePrintCompanyEmail) {
                    setCompanyEmail(settings.purchaseInvoicePrintCompanyEmail);
                    setPrintSettings(prev => ({ ...prev, companyEmail: true }));
                }
                if (settings.purchaseInvoiceShowCompanyEmail !== undefined) {
                    setPrintSettings(prev => ({ ...prev, companyEmail: settings.purchaseInvoiceShowCompanyEmail || false }));
                }
                if (settings.purchaseInvoicePrintCompanyGstNumber) {
                    setCompanyGstin(settings.purchaseInvoicePrintCompanyGstNumber);
                    setPrintSettings(prev => ({ ...prev, companyGstin: true }));
                }
                if (settings.purchaseInvoiceShowCompanyGstNumber !== undefined) {
                    setPrintSettings(prev => ({ ...prev, companyGstin: settings.purchaseInvoiceShowCompanyGstNumber || false }));
                }

                if (settings.purchaseInvoiceShowGstPercent !== undefined) {
                    setPrintSettings(prev => ({ ...prev, showGstPercent: settings.purchaseInvoiceShowGstPercent || false }));
                }
                if (settings.purchaseInvoiceShowGstType !== undefined) {
                    setPrintSettings(prev => ({ ...prev, showGstType: settings.purchaseInvoiceShowGstType || false }));
                }

            } catch (error) {
                console.error("Failed to load settings:", error);
                showSnackbar("Failed to load settings", "error");
            } finally {
                setIsLoading(false);
            }
        };

        fetchSettings();
    }, [isInitialized]);

    // Purchase invoice list: bill date (off) vs entry date (on). Stored per device.
    const [listByEntryDate, setListByEntryDate] = useState(false);
    useEffect(() => {
        setListByEntryDate(getPurchaseListDateBasis() === 'entry');
    }, []);
    const toggleListByEntryDate = () => {
        const next = !listByEntryDate;
        setListByEntryDate(next);
        setPurchaseListDateBasis(next ? 'entry' : 'purchase');
        showSnackbar(
            next ? 'Purchase invoices will be listed by entry date' : 'Purchase invoices will be listed by purchase date',
            'success'
        );
    };

    const onToggle = (key: string) => {
        setStates((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const togglePurchaseColumn = (key: string) => {
        setPurchaseColumns(prev => prev.map(col => {
            if (col.key === key && !col.disabled) {
                return { ...col, checked: !col.checked };
            }
            return col;
        }));
    };

    // Toast Notification State
    const [snackbar, setSnackbar] = useState({
        show: false,
        message: '',
        type: 'error' as 'error' | 'success'
    });

    const showSnackbar = (message: string, type: 'error' | 'success' = 'error') => {
        setSnackbar({
            show: true,
            message,
            type
        });

        // Auto-hide after 3 seconds
        setTimeout(() => {
            setSnackbar(prev => ({ ...prev, show: false }));
        }, 3000);
    };

    // Helper to map keys to PascalCase for API
    // (Removed duplicate definition)

    const handleSaveSettings = async () => {
        try {
            setIsSaving(true);

            // Construct hierarchical Column Visibility
            const columnVisibilityMap: Record<string, boolean> = {};
            const columnOrderMap: Record<string, string> = {};

            purchaseColumns.forEach((col, index) => {
                columnVisibilityMap[col.key] = col.checked;
                columnOrderMap[(index + 1).toString()] = col.key;
            });

            const currentColumnVisibility: PurchaseInvoiceItemColumnVisibility = {
                columnVisibility: columnVisibilityMap,
                columnOrder: columnOrderMap
            };

            // Construct Request Payload aligned to new API requirements
            const payload: PurchaseInvoiceSettingsRequest = {
                purchaseInvoiceEnableType: states['purchaseTypes'],
                purchaseInvoiceDefaultType: defaultTypeId,
                purchaseInvoiceCustomTypeNames: customTypeNames,
                purchaseInvoiceEnableDateChange: states['dateChange'] || false,
                purchaseInvoiceEnableTimeChange: states['timeChange'] || false,
                purchaseInvoiceEnableReference: states['reference'],
                purchaseInvoiceEnableSalesman: states['salesPerson'],
                purchaseInvoiceTaxInclusive: states['taxInclusive'],
                purchaseInvoiceShowBeforeTax: states['discountBefore'],
                purchaseInvoiceEnableBeforeTaxDiscount1: enableBeforeTaxDiscount1,
                purchaseInvoiceEnableBeforeTaxDiscount2: enableBeforeTaxDiscount2,
                purchaseInvoiceEnableBeforeTaxAdjustment: enableBeforeTaxAdjustment,
                purchaseInvoiceEnableBeforeTaxAddition: enableBeforeTaxAddition,
                purchaseInvoiceGstType: gstType,
                purchaseInvoiceGstPercent: parseFloat(gstPercent) || 0,
                purchaseInvoiceEstimatePercent: parseFloat(estimatePercent) || 0,
                purchaseInvoiceShowAfterTax: states['discountAfter'],
                purchaseInvoiceEnableAfterTaxDiscount1: enableAfterTaxDiscount1,
                purchaseInvoiceEnableAfterTaxDiscount2: enableAfterTaxDiscount2,
                purchaseInvoiceEnableAfterTaxAdjustment: enableAfterTaxAdjustment,
                purchaseInvoiceEnableAfterTaxAddition: enableAfterTaxAddition,
                purchaseInvoiceEnableFreightAmount: states['freightAmount'],
                purchaseInvoiceEnablePurchaseNote: states['purchaseNote'],
                purchaseInvoiceEnableReturnOption: states['createReturn'],
                purchaseInvoiceEnableReturnRef: states['returnRef'],
                purchaseInvoiceEnableUnknownItem: states['unknownItem'] || false,
                purchaseInvoiceItemColumnVisibility: currentColumnVisibility,
                purchaseInvoicePaymentMethodEnableUPI: purchaseUPI,
                purchaseInvoicePaymentMethodEnableCard: purchaseCard,
                purchaseInvoicePaymentMethodEnableCash: purchaseCash,
                purchaseInvoicePaymentMethodEnableCheque: purchaseCheque,
                purchaseInvoicePaymentMethodEnableBNPL: purchaseBNPL,
                purchaseInvoicePaymentMethodCustomMethods: purchaseCustomMethods,
                salesOrderPaymentMethodEnableUPI: salesUPI,
                salesOrderPaymentMethodEnableCard: salesCard,
                salesOrderPaymentMethodEnableCash: salesCash,
                salesOrderPaymentMethodEnableCheque: salesCheque,
                salesOrderPaymentMethodEnableBNPL: salesBNPL,
                salesOrderPaymentMethodCustomMethods: salesCustomMethods,
                purchaseInvoiceTemplate: selectedTemplate,
                purchaseInvoicePrimaryColor: primaryColor,
                purchaseInvoicePaperType: paperType,
                purchaseInvoiceExtraSpaceTop: extraSpaceTop,
                purchaseInvoiceEndingNote: endingNote || "",
                purchaseInvoicePrintTableColumns: {
                    itemName: true,
                    qty: true,
                    rate: true,
                    totalAmount: true
                },
                purchaseInvoicePrintCompanyName: companyName || undefined,
                purchaseInvoiceShowCompanyName: printSettings.companyName,
                purchaseInvoicePrintCompanyLogo: logoPreview || undefined,
                purchaseInvoiceShowCompanyLogo: printSettings.companyLogo,
                purchaseInvoicePrintCompanyAddress: companyAddress || undefined,
                purchaseInvoiceShowCompanyAddress: printSettings.companyAddress,
                purchaseInvoicePrintCompanyEmail: companyEmail || undefined,
                purchaseInvoiceShowCompanyEmail: printSettings.companyEmail,
                purchaseInvoicePrintCompanyPhone: companyPhone || undefined,
                purchaseInvoiceShowCompanyPhone: printSettings.companyPhone,
                purchaseInvoicePrintCompanyGstNumber: companyGstin || undefined,
                purchaseInvoiceShowCompanyGstNumber: printSettings.companyGstin,
                purchaseInvoiceShowGstPercent: showGstPercent,
                purchaseInvoiceShowGstType: showGstType
            };

            await savePurchaseInvoiceSettings(payload);
            showSnackbar("Purchase invoice settings updated successfully", "success");
        } catch (error) {
            console.error("Save settings error:", error);
            showSnackbar("Failed to update settings", "error");
        } finally {
            setIsSaving(false);
        }
    };

    // ... existing logic ...

    if (isLoading) {
        return (
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex items-center justify-center h-[calc(100vh-100px)]">
                    <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5]" />
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <DashboardHeader />

            {/* Breadcrumb */}
            <nav className="mb-0 text-sm" aria-label="Breadcrumb">
                <ol
                    className="flex items-center gap-2 text-[#64748B]"
                    style={{ fontFamily: "DM Sans" }}
                >
                    <li>
                        <Link
                            href="/dashboard/settings"
                            className="hover:text-[#4F46E5] transition-colors"
                        >
                            Settings
                        </Link>
                    </li>
                    <li className="text-[#94A3B8]">/</li>
                    <li className="text-[#1E293B] font-medium">Purchase Options</li>
                </ol>
            </nav>

            <div className="mt-1 mb-5">
                <h2
                    className="text-[#1E293B]"
                    style={{
                        fontFamily: "DM Sans",
                        fontWeight: 700,
                        fontSize: "24px",
                        lineHeight: "24px",
                        letterSpacing: "-0.02em",
                    }}
                >
                    Purchase Options
                </h2>
            </div>

            {/* Main Content - Grid Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* General Card */}
                <div className={`${cardBase} gap-6`} style={{ minHeight: "520px" }}>
                    <h3
                        className="text-xl font-bold text-[#1E293B] tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans" }}
                    >
                        General
                    </h3>

                    {/* Invoice Number Format - Styled as per design description */}
                    <div className="flex flex-col gap-3">
                        <label
                            className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                            style={{ fontFamily: "DM Sans" }}
                        >
                            Invoice Number Format
                        </label>
                        <div className="flex items-center bg-[#F9FAFB] border border-[#F0F0F0] rounded-xl overflow-hidden relative h-[48px]">
                            <input
                                type="text"
                                value={`${formatPrefix}${(() => {
                                    const n = Math.max(parseInt(formatStart || "0", 10) || 0, 0);
                                    const digits = Math.max(parseInt(formatMinDigits || "1", 10) || 1, 1);
                                    return `${n}`.padStart(digits, "0");
                                })()}${formatSuffix}`}
                                readOnly
                                className="flex-1 bg-transparent px-4 py-3 text-[#94A3B8] placeholder:text-[#94A3B8] outline-none cursor-default"
                                style={{ fontFamily: "DM Sans" }}
                            />
                            <div className="h-full w-px bg-[#F0F0F0]" aria-hidden />
                            <button
                                type="button"
                                className="px-4 py-3 text-[#4F46E5] hover:bg-[#EEF2FF] transition-colors"
                                aria-label="Open invoice number format options"
                                onClick={() => setShowFormatModal(true)}
                            >
                                <SlidersHorizontal className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* General Toggles */}
                    <div className="flex flex-col gap-5">
                        {generalToggles.map((item) => {
                            const active = states[item.key];
                            return (
                                <div key={item.key} className="flex flex-col gap-4">
                                    <div className="flex items-start gap-4">
                                        <Switcher1
                                            checked={active}
                                            onChange={() => onToggle(item.key)}
                                            size="sm"
                                            className="mt-1"
                                        />
                                        <div className="flex-1">
                                            <p
                                                className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                                                style={{ fontFamily: "DM Sans" }}
                                            >
                                                {item.title}
                                            </p>
                                            <p
                                                className="text-sm text-[#94A3B8]"
                                                style={{ fontFamily: "DM Sans" }}
                                            >
                                                {item.description}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        {/* Invoice list date basis */}
                        <div className="flex items-start gap-4 pt-5 border-t border-[#F1F5F9]">
                            <Switcher1
                                checked={listByEntryDate}
                                onChange={toggleListByEntryDate}
                                size="sm"
                                className="mt-1"
                            />
                            <div className="flex-1">
                                <p className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]">
                                    List invoices by entry date
                                </p>
                                <p className="text-sm text-[#94A3B8]">
                                    {listByEntryDate
                                        ? 'On: the Purchase Invoice list shows and sorts by the date the bill was entered in the ERP.'
                                        : 'Off: the Purchase Invoice list shows and sorts by the purchase (bill) date.'}
                                </p>
                                <p className="text-xs text-[#94A3B8] mt-1">Saved instantly on this device.</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tax and Additions Card */}
                <div className={`${cardBase} gap-6`} style={{ minHeight: "520px" }}>
                    <h3
                        className="text-xl font-bold text-[#1E293B] tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans" }}
                    >
                        Tax and Additions
                    </h3>

                    {/* Tax Toggles (Discount Before/After) */}
                    <div className="flex flex-col gap-5">
                        {taxToggles.map((item) => {
                            const active = states[item.key];
                            return (
                                <div key={item.key} className="flex flex-col gap-4">
                                    <div className="flex items-start gap-4">
                                        <Switcher1
                                            checked={active}
                                            onChange={() => onToggle(item.key)}
                                            size="sm"
                                            className="mt-1"
                                        />
                                        <div className="flex-1">
                                            <p
                                                className="text-base font-semibold text-[#000000] tracking-[-0.02em]"
                                                style={{ fontFamily: "DM Sans" }}
                                            >
                                                {item.title}
                                            </p>
                                            <p
                                                className="text-[13px] text-[#94A3B8] mt-1 tracking-[-0.02em]"
                                                style={{ fontFamily: "DM Sans", lineHeight: "1.25" }}
                                            >
                                                {item.description}
                                            </p>
                                        </div>
                                    </div>

                                    {item.key === "discountBefore" && active && (
                                        <div className="ml-12 flex flex-col gap-5 mt-2">
                                            {[
                                                { label: "Discount 1", state: enableBeforeTaxDiscount1, setter: setEnableBeforeTaxDiscount1 },
                                                { label: "Discount 2", state: enableBeforeTaxDiscount2, setter: setEnableBeforeTaxDiscount2 },
                                                { label: "Adjustment", state: enableBeforeTaxAdjustment, setter: setEnableBeforeTaxAdjustment },
                                                { label: "Addition", state: enableBeforeTaxAddition, setter: setEnableBeforeTaxAddition },
                                            ].map((sub, idx) => (
                                                <div key={idx} className="flex items-start gap-4">
                                                    <Switcher1
                                                        checked={sub.state}
                                                        onChange={() => sub.setter(!sub.state)}
                                                        size="sm"
                                                        className="mt-1"
                                                    />
                                                    <div className="flex-1 flex flex-col gap-1">
                                                        <p className="text-base font-semibold text-[#000000] tracking-[-0.02em]" style={{ fontFamily: "DM Sans" }}>
                                                            {sub.label}
                                                        </p>
                                                        <p className="text-[13px] text-[#94A3B8] tracking-[-0.02em]" style={{ fontFamily: "DM Sans", lineHeight: "1.25" }}>
                                                            Enable this to add a {sub.label.toLowerCase()} field
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {item.key === "discountAfter" && active && (
                                        <div className="ml-12 flex flex-col gap-5 mt-2">
                                            {[
                                                { label: "Discount 1", state: enableAfterTaxDiscount1, setter: setEnableAfterTaxDiscount1 },
                                                { label: "Discount 2", state: enableAfterTaxDiscount2, setter: setEnableAfterTaxDiscount2 },
                                                { label: "Adjustment", state: enableAfterTaxAdjustment, setter: setEnableAfterTaxAdjustment },
                                                { label: "Addition", state: enableAfterTaxAddition, setter: setEnableAfterTaxAddition },
                                            ].map((sub, idx) => (
                                                <div key={idx} className="flex items-start gap-4">
                                                    <Switcher1
                                                        checked={sub.state}
                                                        onChange={() => sub.setter(!sub.state)}
                                                        size="sm"
                                                        className="mt-1"
                                                    />
                                                    <div className="flex-1 flex flex-col gap-1">
                                                        <p className="text-base font-semibold text-[#000000] tracking-[-0.02em]" style={{ fontFamily: "DM Sans" }}>
                                                            {sub.label}
                                                        </p>
                                                        <p className="text-[13px] text-[#94A3B8] tracking-[-0.02em]" style={{ fontFamily: "DM Sans", lineHeight: "1.25" }}>
                                                            Enable this to add a {sub.label.toLowerCase()} field
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* GST Type Selector */}
                    <div className="flex flex-col gap-4 mt-2">
                        <div className="flex flex-col gap-2">
                            <div className="flex justify-between items-center w-full">
                                <p
                                    className="text-base font-semibold text-[#000000] tracking-[-0.02em]"
                                    style={{ fontFamily: "DM Sans" }}
                                >
                                    GST Type
                                </p>
                                <Switcher1
                                    checked={showGstType}
                                    onChange={() => setShowGstType(!showGstType)}
                                />
                            </div>
                            <p
                                className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                                style={{ fontFamily: "DM Sans" }}
                            >
                                Instruction if exist
                            </p>
                        </div>

                        <div className="flex gap-4">
                            {/* State GST Button */}
                            <button
                                type="button"
                                onClick={() => setGstType("state")}
                                className={`flex flex-col items-center justify-center w-[103px] h-[65px] rounded-xl border transition-all ${gstType === "state"
                                    ? "bg-[rgba(79,70,229,0.7)] border-[rgba(79,70,229,0.5)]"
                                    : "border-[rgba(79,70,229,0.5)] bg-white"
                                    }`}
                            >
                                <span
                                    className={`text-base font-semibold ${gstType === "state" ? "text-[#F6F7FB]" : "text-[#4F46E5]"
                                        }`}
                                    style={{ fontFamily: "DM Sans" }}
                                >
                                    State
                                </span>
                                <div
                                    className={`w-[70px] h-0 border-t ${gstType === "state"
                                        ? "border-dashed border-[#F6F7FB]"
                                        : "border-dashed border-[rgba(79,70,229,0.2)]"
                                        } my-1`}
                                />
                                <span
                                    className={`text-[11px] font-medium ${gstType === "state"
                                        ? "text-[rgba(246,247,251,0.9)]"
                                        : "text-[rgba(79,70,229,0.6)]"
                                        }`}
                                    style={{ fontFamily: "DM Sans" }}
                                >
                                    SCGT + CGST
                                </span>
                            </button>

                            {/* Central GST Button */}
                            <button
                                type="button"
                                onClick={() => setGstType("central")}
                                className={`flex flex-col items-center justify-center w-[103px] h-[65px] rounded-xl border transition-all ${gstType === "central"
                                    ? "bg-[rgba(79,70,229,0.7)] border-[rgba(79,70,229,0.5)]"
                                    : "border-[rgba(79,70,229,0.5)] bg-white"
                                    }`}
                            >
                                <span
                                    className={`text-base font-semibold ${gstType === "central" ? "text-[#F6F7FB]" : "text-[#4F46E5]"
                                        }`}
                                    style={{ fontFamily: "DM Sans" }}
                                >
                                    Central
                                </span>
                                <div
                                    className={`w-[70px] h-0 border-t ${gstType === "central"
                                        ? "border-dashed border-[#F6F7FB]"
                                        : "border-dashed border-[rgba(79,70,229,0.2)]"
                                        } my-1`}
                                />
                                <span
                                    className={`text-[11px] font-medium ${gstType === "central"
                                        ? "text-[rgba(246,247,251,0.9)]"
                                        : "text-[rgba(79,70,229,0.6)]"
                                        }`}
                                    style={{ fontFamily: "DM Sans" }}
                                >
                                    IGST
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* GST Percentage */}
                    <div className="flex flex-col gap-3">
                        <div className="flex justify-between items-center w-full">
                            <label
                                className="text-base font-semibold text-[#0F172A] tracking-[-0.02em]"
                                style={{ fontFamily: "DM Sans" }}
                            >
                                GST Percentage
                            </label>
                            <Switcher1
                                checked={showGstPercent}
                                onChange={() => setShowGstPercent(!showGstPercent)}
                            />
                        </div>
                        <div className="flex items-center bg-[rgba(217,217,217,0.16)] rounded-[14px] px-6 h-[48px] relative">
                            <input
                                type="number"
                                value={gstPercent || ""}
                                onChange={(e) => setGstPercent(e.target.value)}
                                placeholder="Enter GST %"
                                className="flex-1 bg-transparent text-[#1E293B] placeholder:text-[#94A3B8] text-[16px] outline-none"
                                style={{ fontFamily: "DM Sans" }}
                            />
                        </div>
                    </div>

                    {/* Margin % */}
                    <div className="flex flex-col gap-3">
                        <label
                            className="text-base font-semibold text-[#0F172A] tracking-[-0.02em]"
                            style={{ fontFamily: "DM Sans" }}
                        >
                            Margin %
                        </label>
                        <div className="flex items-center bg-[rgba(217,217,217,0.16)] rounded-[14px] px-6 h-[48px] relative">
                            <input
                                type="number"
                                value={estimatePercent || ""}
                                onChange={(e) => setEstimatePercent(e.target.value)}
                                placeholder="Enter Margin %"
                                className="flex-1 bg-transparent text-[#1E293B] placeholder:text-[#94A3B8] text-[16px] outline-none"
                                style={{ fontFamily: "DM Sans" }}
                            />
                        </div>
                    </div>

                    {/* Bottom Toggles (Freight, Return Ref) */}
                    <div className="flex flex-col gap-5 mt-2">
                        {bottomToggles.map((item) => {
                            const active = states[item.key];
                            return (
                                <div key={item.key} className="flex flex-col gap-4">
                                    <div className="flex items-start gap-4">
                                        <Switcher1
                                            checked={active}
                                            onChange={() => onToggle(item.key)}
                                            size="sm"
                                            className="mt-1"
                                        />
                                        <div className="flex-1">
                                            <p
                                                className="text-base font-semibold text-[#000000] tracking-[-0.02em]"
                                                style={{ fontFamily: "DM Sans" }}
                                            >
                                                {item.title}
                                            </p>
                                            <p
                                                className="text-[13px] text-[#94A3B8] mt-1 tracking-[-0.02em]"
                                                style={{ fontFamily: "DM Sans", lineHeight: "1.25" }}
                                            >
                                                {item.description}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Purchase Invoice Custom Types */}
            <div className={`${cardBase} mb-6`}>
                <h3 className="text-xl font-bold text-[#1E293B] tracking-[-0.02em]" style={{ fontFamily: "DM Sans" }}>
                    Purchase Invoice Custom Types
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
                    {/* Default Type Selector */}
                    <div className="flex flex-col gap-2">
                        <label className="text-base font-semibold text-[#1E293B]" style={{ fontFamily: "DM Sans" }}>
                            Default Type
                        </label>
                        <div className="relative">
                            <select
                                value={defaultTypeId}
                                onChange={(e) => setDefaultTypeId(e.target.value)}
                                className="w-full h-11 bg-[#F9FAFB] border border-[#F0F0F0] rounded-xl px-4 outline-none appearance-none cursor-pointer"
                                style={{ fontFamily: "DM Sans" }}
                            >
                                <option value="general">General</option>
                                {Object.keys(customTypeNames).map(typeKey => (
                                    <option key={typeKey} value={typeKey}>{customTypeNames[typeKey] || typeKey}</option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none" />
                        </div>
                    </div>

                    {/* Type Rename Inputs */}
                    {Object.keys(customTypeNames).map((typeKey) => (
                        <div key={typeKey} className="flex flex-col gap-2">
                            <label className="text-base font-semibold text-[#1E293B]" style={{ fontFamily: "DM Sans" }}>
                                {typeKey.charAt(0).toUpperCase() + typeKey.slice(1)} Display Name
                            </label>
                            <input
                                type="text"
                                value={customTypeNames[typeKey]}
                                onChange={(e) => setCustomTypeNames(prev => ({ ...prev, [typeKey]: e.target.value }))}
                                placeholder={`Enter name for ${typeKey}`}
                                className="h-11 bg-[#F9FAFB] border border-[#F0F0F0] rounded-xl px-4 outline-none placeholder:text-[#94A3B8]"
                                style={{ fontFamily: "DM Sans" }}
                            />
                        </div>
                    ))}
                </div>
            </div>

            {/* Design & Print Settings */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* Design Card */}
                <div className={`${cardBase} gap-6`}>
                    <h3 className="text-xl font-bold text-[#1E293B] tracking-[-0.02em]" style={{ fontFamily: "DM Sans" }}>
                        Design
                    </h3>

                    {/* Template Selection */}
                    <div className="flex justify-between items-center gap-6">
                        <button
                            type="button"
                            onClick={() =>
                                setPurchaseTypeIndex((prev) =>
                                    prev > 0 ? prev - 1 : purchaseTypes.length - 1
                                )
                            }
                            className="w-6 h-6 flex items-center justify-center transition-opacity hover:opacity-70"
                        >
                            <ArrowLeft className="w-6 h-6 text-[#171717]" />
                        </button>
                        <div className="flex items-center gap-6">
                            {purchaseTypes.map((type, idx) => {
                                const isSelected = purchaseTypeIndex === idx;
                                return (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setPurchaseTypeIndex(idx)}
                                        className="flex flex-col items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
                                    >
                                        <div
                                            className={`w-12 h-16 rounded-lg transition-all ${isSelected
                                                ? "bg-[#4F46E5] shadow-md scale-110"
                                                : "bg-[#E8E8E8] hover:bg-[#D0D0D0]"
                                                }`}
                                        />
                                        <span
                                            className={`text-[12px] font-medium tracking-[-0.02em] ${isSelected ? "text-[#4F46E5]" : "text-[#000000]"
                                                }`}
                                            style={{ fontFamily: "DM Sans" }}
                                        >
                                            {type}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        <button
                            type="button"
                            onClick={() =>
                                setPurchaseTypeIndex((prev) =>
                                    prev < purchaseTypes.length - 1 ? prev + 1 : 0
                                )
                            }
                            className="w-6 h-6 flex items-center justify-center transition-opacity hover:opacity-70"
                        >
                            <ArrowRight className="w-6 h-6 text-[#171717]" />
                        </button>
                    </div>

                    {/* Primary Color */}
                    <div className="flex flex-col gap-8">
                        <div className="flex flex-col gap-3">
                            <h4
                                className="text-[18px] font-semibold text-[#000000] tracking-[-0.02em]"
                                style={{ fontFamily: "DM Sans", lineHeight: "1" }}
                            >
                                Choose Primary color
                            </h4>
                            <div className="w-full h-px bg-[#94A3B8]/60" />
                        </div>

                        <div className="flex items-start gap-5">
                            {/* Color Palette Grid */}
                            <div className="flex flex-col">
                                <div className="grid grid-cols-6 gap-4">
                                    {colorPalette.map((color, idx) => {
                                        const isSelected = primaryColor === color;
                                        return (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => {
                                                    setPrimaryColor(color);
                                                    setHexCode(color);
                                                }}
                                                className="relative w-6 h-6 rounded-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-offset-2 transition-all"
                                                style={{ backgroundColor: color }}
                                                aria-label={`Select color ${color}`}
                                            >
                                                {isSelected && (
                                                    <div className="absolute inset-0 rounded-full border-2 border-[#1E293B] pointer-events-none" />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Vertical Divider */}
                            <div className="w-px h-[52px] bg-[#94A3B8]/60" />

                            {/* HEX Code Input */}
                            <div className="flex flex-col gap-1 relative">
                                <label
                                    className="text-[14px] font-semibold text-[#1E293B] tracking-[-0.02em]"
                                    style={{ fontFamily: "DM Sans", lineHeight: "1" }}
                                >
                                    HEX Code
                                </label>
                                <div className="relative w-[120px]">
                                    <input
                                        type="text"
                                        value={hexCode}
                                        onChange={(e) => {
                                            let val = e.target.value
                                                .replace(/[^#0-9A-Fa-f]/g, "")
                                                .slice(0, 7);
                                            if (!val.startsWith("#") && val.length > 0) {
                                                val = "#" + val.replace(/#/g, "");
                                            }
                                            setHexCode(val);
                                            if (val.length === 7 && val.startsWith("#")) {
                                                setPrimaryColor(val);
                                            }
                                        }}
                                        placeholder="######"
                                        className="w-full h-8 rounded-[12px] bg-[rgba(217,217,217,0.16)] px-3 pr-10 text-[13px] text-[#94A3B8] outline-none placeholder:text-[#94A3B8]"
                                        style={{ fontFamily: "DM Sans" }}
                                    />
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setShowColorPicker((prev) => !prev);
                                        }}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity"
                                        aria-label="Open color picker"
                                    >
                                        <svg
                                            width="18"
                                            height="18"
                                            viewBox="0 0 20 20"
                                            fill="none"
                                            xmlns="http://www.w3.org/2000/svg"
                                        >
                                            <circle
                                                cx="10"
                                                cy="10"
                                                r="9"
                                                stroke="#64748B"
                                                strokeWidth="1"
                                                fill="none"
                                            />
                                            <circle
                                                cx="10"
                                                cy="10"
                                                r="5"
                                                fill={primaryColor}
                                                opacity="0.3"
                                            />
                                            <circle cx="10" cy="10" r="2" fill={primaryColor} />
                                        </svg>
                                    </button>
                                </div>

                                {/* Color Picker Popup */}
                                {showColorPicker && (
                                    <div
                                        ref={colorPickerRef}
                                        className="absolute z-50 mt-2"
                                        style={{ top: "100%", right: 0 }}
                                    >
                                        <div className="shadow-lg rounded-lg overflow-hidden">
                                            <SketchPicker
                                                color={primaryColor}
                                                onChange={handleColorChange}
                                                disableAlpha={true}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Paper Type & Ending Note */}
                    <div className="flex flex-col sm:flex-row gap-6">
                        <div className="flex-1 flex flex-col gap-3">
                            <label className="text-base font-semibold text-[#1E293B]" style={{ fontFamily: "DM Sans" }}>
                                Paper Type
                            </label>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setPaperType("regular")}
                                    className={`flex-1 h-11 rounded-xl border transition-all ${paperType === "regular" ? "bg-[#4F46E5] text-white border-[#4F46E5]" : "bg-white text-[#1E293B] border-[#F0F0F0]"}`}
                                >
                                    Regular
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPaperType("thermal")}
                                    className={`flex-1 h-11 rounded-xl border transition-all ${paperType === "thermal" ? "bg-[#4F46E5] text-white border-[#4F46E5]" : "bg-white text-[#1E293B] border-[#F0F0F0]"}`}
                                >
                                    Thermal
                                </button>
                            </div>
                        </div>
                        <div className="flex-1 flex flex-col gap-3">
                            <label className="text-base font-semibold text-[#1E293B]" style={{ fontFamily: "DM Sans" }}>
                                Extra Space Top (px)
                            </label>
                            <input
                                type="number"
                                value={extraSpaceTop}
                                onChange={(e) => setExtraSpaceTop(parseInt(e.target.value) || 0)}
                                className="h-11 bg-[#F9FAFB] border border-[#F0F0F0] rounded-xl px-4 outline-none"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-3">
                        <label className="text-base font-semibold text-[#1E293B]" style={{ fontFamily: "DM Sans" }}>
                            Ending Note
                        </label>
                        <textarea
                            value={endingNote}
                            onChange={(e) => setEndingNote(e.target.value)}
                            rows={3}
                            placeholder="Add a thank you note or terms..."
                            className="w-full bg-[#F9FAFB] border border-[#F0F0F0] rounded-xl p-4 outline-none resize-none"
                        />
                    </div>
                </div>

                {/* Company Information Card */}
                <div className={`${cardBase} gap-5`}>
                    <h3 className="text-xl font-bold text-[#1E293B] tracking-[-0.02em]" style={{ fontFamily: "DM Sans" }}>
                        Company Information (Print Only)
                    </h3>

                    <div className="flex flex-col gap-4">
                        {[
                            { key: 'companyName', label: 'Company Name', value: companyName, setter: setCompanyName },
                            { key: 'companyAddress', label: 'Address', value: companyAddress, setter: setCompanyAddress },
                            { key: 'companyPhone', label: 'Phone', value: companyPhone, setter: setCompanyPhone },
                            { key: 'companyEmail', label: 'Email', value: companyEmail, setter: setCompanyEmail },
                            { key: 'companyGstin', label: 'GSTIN/Tax ID', value: companyGstin, setter: setCompanyGstin },
                        ].map((field) => (
                            <div key={field.key} className="flex flex-col gap-2">
                                <div className="flex justify-between items-center">
                                    <label className="text-base font-semibold text-[#1E293B]" style={{ fontFamily: "DM Sans" }}>
                                        {field.label}
                                    </label>
                                    <Switcher1
                                        checked={printSettings[field.key as keyof typeof printSettings]}
                                        onChange={() => setPrintSettings(prev => ({ ...prev, [field.key]: !prev[field.key as keyof typeof printSettings] }))}
                                        size="sm"
                                    />
                                </div>
                                <input
                                    type="text"
                                    value={field.value}
                                    onChange={(e) => field.setter(e.target.value)}
                                    className="h-11 bg-[#F9FAFB] border border-[#F0F0F0] rounded-xl px-4 outline-none"
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Purchase Table Columns */}
            <div className={`${cardBase} mb-6 rounded-[20px] p-8 gap-9`}>
                <div className="flex flex-col gap-4">
                    <h3
                        className="text-[18px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans" }}
                    >
                        Purchase Table Columns
                    </h3>
                    <div
                        className="grid gap-x-4 gap-y-1"
                        style={{
                            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        }}
                    >
                        {purchaseColumns.map((col) => (
                            <button
                                key={col.key}
                                type="button"
                                onClick={() => togglePurchaseColumn(col.key)}
                                className={`flex items-center gap-3 px-3 py-1 rounded-[12px] text-left ${col.disabled
                                    ? "opacity-60 cursor-not-allowed"
                                    : "cursor-pointer hover:bg-[#F9FAFB]"
                                    }`}
                                style={{ fontFamily: "DM Sans" }}
                                disabled={!!col.disabled}
                            >
                                <span
                                    className={`flex items-center justify-center w-5 h-5 rounded-[6px] border ${col.checked
                                        ? "bg-[#4F46E5] border-[#4F46E5]"
                                        : "bg-white border-[#E0E0E0]"
                                        }`}
                                >
                                    {col.checked && <Check className="w-3.5 h-3.5 text-white" />}
                                </span>
                                <span
                                    className={`text-[14px] font-medium ${col.checked ? "text-[#1E293B]" : "text-[#94A3B8]"
                                        }`}
                                >
                                    {col.label}
                                </span>
                                {col.info && (
                                    <span className="flex items-center justify-center w-4 h-4 rounded-full bg-[#94A3B8] text-[10px] italic text-white">
                                        i
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Preview header only */}
                {/* Preview header only */}
                <div className="w-full border border-[#94A3B8]/60 rounded-2xl overflow-hidden overflow-x-auto">
                    <table className="min-w-full border-collapse">
                        <thead>
                            <tr className="bg-[rgba(79,70,229,0.12)] h-14 border-b border-[#94A3B8]/30">
                                {purchaseColumns
                                    .filter((col) => col.checked)
                                    .map((col) => (
                                        <th
                                            key={col.key}
                                            className="px-4 text-left border-r border-[#94A3B8]/30 last:border-r-0 whitespace-nowrap align-middle"
                                            style={{
                                                minWidth: "150px",
                                                fontFamily: "DM Sans",
                                                fontStyle: "normal",
                                                fontWeight: 500,
                                                fontSize: "13px",
                                                lineHeight: "16px",
                                                letterSpacing: "-0.02em",
                                                color: col.disabled ? "#94A3B8" : "#1E293B"
                                            }}
                                        >
                                            {col.label}
                                        </th>
                                    ))}
                            </tr>
                        </thead>
                        <tbody>
                            {/* Empty Row 1 */}
                            <tr className="h-10 border-b border-[#94A3B8]/20">
                                {purchaseColumns.filter(c => c.checked).map((col, i) => (
                                    <td
                                        key={i}
                                        className="border-r border-[#94A3B8]/20 last:border-r-0"
                                    />
                                ))}
                            </tr>

                            {/* Empty Row 2 */}
                            <tr className="h-10">
                                {purchaseColumns.filter(c => c.checked).map((col, i) => (
                                    <td
                                        key={i}
                                        className="border-r border-[#94A3B8]/20 last:border-r-0"
                                    />
                                ))}
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 mb-6 flex flex-col sm:flex-row gap-4 justify-end pr-8">
                <button
                    type="button"
                    onClick={() => {
                        window.history.back();
                    }}
                    className="w-full sm:w-auto px-8 h-11 rounded-[27px] bg-[rgba(148,163,184,0.2)] text-[#94A3B8] font-semibold tracking-[-0.02em] hover:bg-[rgba(148,163,184,0.3)] transition-colors"
                    style={{ fontFamily: "DM Sans" }}
                >
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={handleSaveSettings}
                    disabled={isSaving}
                    className="w-full sm:w-auto px-8 h-11 rounded-[27px] bg-[#4F46E5] text-white font-semibold tracking-[-0.02em] shadow-sm hover:brightness-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ fontFamily: "DM Sans" }}
                >
                    {isSaving ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Saving...
                        </>
                    ) : (
                        "Save Settings"
                    )}
                </button>
            </div>

            {/* Invoice Format Modal */}
            {showFormatModal && (
                <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 px-4">
                    <div className="w-full max-w-[470px] rounded-[32px] bg-white shadow-lg p-8 flex flex-col gap-8">
                        <h3
                            className="text-[24px] leading-6 font-bold text-[#1E293B] tracking-[-0.02em]"
                            style={{ fontFamily: "DM Sans" }}
                        >
                            Custom Invoice Number
                        </h3>

                        {/* Mode */}
                        <div
                            className="flex flex-col gap-6"
                            style={{ fontFamily: "DM Sans" }}
                        >
                            <label className="flex items-center gap-3 text-[#253858] text-[16px] leading-6 font-medium cursor-pointer">
                                <input
                                    type="radio"
                                    name="formatMode"
                                    value="manual"
                                    checked={formatMode === "manual"}
                                    onChange={() => setFormatMode("manual")}
                                    className="sr-only"
                                />
                                <span
                                    className={`flex items-center justify-center w-5 h-5 rounded-[10px] border transition-colors ${formatMode === "manual"
                                        ? "border-[#059669]"
                                        : "border-[#667085]"
                                        }`}
                                >
                                    {formatMode === "manual" && (
                                        <span className="w-2.5 h-2.5 rounded-full bg-[#047857]" />
                                    )}
                                </span>
                                Manual Entry
                            </label>
                            <label className="flex items-center gap-3 text-[#344054] text-[16px] leading-6 font-medium cursor-pointer">
                                <input
                                    type="radio"
                                    name="formatMode"
                                    value="auto"
                                    checked={formatMode === "auto"}
                                    onChange={() => setFormatMode("auto")}
                                    className="sr-only"
                                />
                                <span
                                    className={`flex items-center justify-center w-5 h-5 rounded-[10px] border transition-colors ${formatMode === "auto"
                                        ? "border-[#059669]"
                                        : "border-[#667085]"
                                        }`}
                                >
                                    {formatMode === "auto" && (
                                        <span className="w-2.5 h-2.5 rounded-full bg-[#047857]" />
                                    )}
                                </span>
                                Auto-Generated Number
                            </label>
                        </div>

                        <div className="relative" style={{ fontFamily: "DM Sans" }}>
                            {/* Auto section with smooth collapse */}
                            <div
                                className={`flex flex-col gap-6 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] ${formatMode === "auto"
                                    ? "opacity-100 translate-y-0 max-h-[1200px]"
                                    : "opacity-0 -translate-y-1 max-h-0 pointer-events-none"
                                    }`}
                            >
                                <div className="flex flex-col gap-2">
                                    <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">
                                        Prefix
                                    </label>
                                    <input
                                        type="text"
                                        value={formatPrefix}
                                        onChange={(e) => setFormatPrefix(e.target.value)}
                                        placeholder="Enter the starting letters or numbers"
                                        className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                                    />
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">
                                        Start Number
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formatStart}
                                        onChange={(e) => setFormatStart(e.target.value)}
                                        placeholder="Enter beginning number for counting"
                                        className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                                    />
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">
                                        Minimum digit of numbers
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={formatMinDigits}
                                        onChange={(e) => setFormatMinDigits(e.target.value)}
                                        placeholder="Enter minimum number of digits"
                                        className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                                    />
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">
                                        Suffix
                                    </label>
                                    <input
                                        type="text"
                                        value={formatSuffix}
                                        onChange={(e) => setFormatSuffix(e.target.value)}
                                        placeholder="Enter the ending letters or numbers"
                                        className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                                    />
                                </div>

                                <div className="text-[16px] leading-[21px] font-medium text-[#1E293B] text-center">
                                    Invoice Format :{" "}
                                    <span className="text-[#4F46E5] font-semibold">
                                        {`${formatPrefix}${(() => {
                                            const n = Math.max(
                                                parseInt(formatStart || "0", 10) || 0,
                                                0
                                            );
                                            const digits = Math.max(
                                                parseInt(formatMinDigits || "1", 10) || 1,
                                                1
                                            );
                                            const padded = `${n}`.padStart(digits, "0");
                                            return padded;
                                        })()}${formatSuffix}`}
                                    </span>
                                </div>
                            </div>

                            {/* Manual message with smooth appear */}
                            <div
                                className={`text-[16px] leading-[21px] font-medium text-[#1E293B] text-center transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] overflow-hidden ${formatMode === "manual"
                                    ? "opacity-100 translate-y-0 max-h-40"
                                    : "opacity-0 -translate-y-1 max-h-0 pointer-events-none"
                                    }`}
                            >
                                Manual entry selected. You will enter invoice numbers manually.
                            </div>
                        </div>

                        <div
                            className="flex flex-col sm:flex-row sm:justify-center gap-4 pt-2"
                            style={{ fontFamily: "DM Sans" }}
                        >
                            <button
                                type="button"
                                className="w-full sm:w-auto px-12 h-10 rounded-[27px] bg-[rgba(148,163,184,0.2)] text-[#94A3B8] font-semibold tracking-[-0.02em]"
                                onClick={() => setShowFormatModal(false)}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="w-full sm:w-auto px-12 h-10 rounded-[27px] bg-[#4F46E5] text-white font-semibold tracking-[-0.02em]"
                                onClick={() => setShowFormatModal(false)}
                            >
                                Submit
                            </button>
                        </div>
                    </div>
                </div>
            )
            }

            {/* Toast Notification */}
            {snackbar.show && (
                <div
                    className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-md transition-all duration-300 ${snackbar.type === 'error'
                        ? 'bg-red-50 border border-red-200 text-red-800'
                        : 'bg-green-50 border border-green-200 text-green-800'
                        }`}
                    style={{
                        fontFamily: 'DM Sans, sans-serif',
                        fontSize: '14px',
                        fontWeight: 500,
                        maxWidth: '400px',
                        minWidth: '280px',
                    }}
                >
                    {/* Icon */}
                    <div className={`flex-shrink-0 ${snackbar.type === 'error' ? 'text-red-600' : 'text-green-600'}`}>
                        {snackbar.type === 'error' ? (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        ) : (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        )}
                    </div>
                    {/* Message */}
                    <p className="flex-1">{snackbar.message}</p>
                </div>
            )}
        </DashboardLayout >
    );
}
