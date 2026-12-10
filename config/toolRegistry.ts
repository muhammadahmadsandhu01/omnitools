import type { ComponentType } from 'react';

// ============================================================
// Tool Functional Components
// ============================================================
import SaasBurnRateCalculator from '@/components/tools/SaasBurnRateCalculator';
import PreciousMetals from '@/components/tools/PreciousMetals';
import BankStatementConverter from '@/components/tools/BankStatementConverter';
import EmiCalculator from '@/components/tools/EmiCalculator';
import GlobalLandedCostCalculator from '@/components/tools/GlobalLandedCostCalculator';
import GlobalPaymentValidator from '@/components/tools/GlobalPaymentValidator';
import SaasPricingLtvCacModeler from '@/components/tools/SaasPricingLtvCacModeler';
import EInvoiceViewerValidator from '@/components/tools/EInvoiceViewerValidator';
import McpAiToolSchemaBuilder from '@/components/tools/McpAiToolSchemaBuilder';
import ContractorVsEmployeeCalculator from '@/components/tools/ContractorVsEmployeeCalculator';
import MortgageCalculator from '@/components/tools/MortgageCalculator';
import CompoundInterest from '@/components/tools/CompoundInterest';
import SaProvisionalTaxCalculator from '@/components/tools/SaProvisionalTaxCalculator';
import SipCalculator from '@/components/tools/SipCalculator';
import TakeHomePayCalculator from '@/components/tools/take-home-pay-calculator/TakeHomePayCalculator';
import SalaryCalculator from '@/components/tools/SalaryCalculator';
import CryptoConverter from '@/components/tools/CryptoConverter';
import InvoiceGenerator from '@/components/tools/InvoiceGenerator';
import JsonFormatter from '@/components/tools/JsonFormatter';
import OpenapiToTypescript from '@/components/tools/OpenapiToTypescript';
import SvgOptimizer from '@/components/tools/SvgOptimizer';
import YamlJsonConverter from '@/components/tools/YamlJsonConverter';
import CronExpressionGenerator from '@/components/tools/CronExpressionGenerator';
import PasswordGenerator from '@/components/tools/PasswordGenerator';
import JsonConverter from '@/components/tools/JsonConverter';
import CspSecurityHeadersBuilder from '@/components/tools/CspSecurityHeadersBuilder';
import SqliteExplorer from '@/components/tools/SqliteExplorer';
import Base64Encoder from '@/components/tools/Base64Encoder';
import SqlFormatter from '@/components/tools/SqlFormatter';
import RegexTester from '@/components/tools/RegexTester';
import ParquetViewer from '@/components/tools/ParquetViewer';
import PdfMergeSplit from '@/components/tools/PdfMergeSplit';
import BatchInvoiceExtractor from '@/components/tools/BatchInvoiceExtractor';
import PdfScrubber from '@/components/tools/PdfScrubber';
import HarAnalyzer from '@/components/tools/HarAnalyzer';
import ImageToPdf from '@/components/tools/ImageToPdf';
import PdfToWord from '@/components/tools/PdfToWord';
import WordToPdf from '@/components/tools/WordToPdf';
import PdfRedlineCompareStudio from '@/components/tools/PdfRedlineCompareStudio';
import PdfToExcel from '@/components/tools/PdfToExcel';
import ExcelToPdf from '@/components/tools/ExcelToPdf';
import PdfToPpt from '@/components/tools/PdfToPpt';
import PdfToJpg from '@/components/tools/PdfToJpg';
import PdfCompressor from '@/components/tools/PdfCompressor';
import PdfSignerBatesStudio from '@/components/tools/PdfSignerBatesStudio';
import WebpToJpgPng from '@/components/tools/WebpToJpgPng';
import HeicAvifConverter from '@/components/tools/HeicAvifConverter';
import JwtPasetoSamlDebugger from '@/components/tools/JwtPasetoSamlDebugger';
import ImageCompressor from '@/components/tools/ImageCompressor';
import QrGenerator from '@/components/tools/QrGenerator';
import LlmsTxtGenerator from '@/components/tools/LlmsTxtGenerator';
import LocalBusinessContactFinder from '@/components/tools/LocalBusinessContactFinder';
import TextAnalyzer from '@/components/tools/TextAnalyzer';
import TextCaseConverter from '@/components/tools/TextCaseConverter';
import MetaGenerator from '@/components/tools/MetaGenerator';

// ============================================================
// SEO Landing Page Content Components
// ============================================================
import SaasBurnRateCalculatorSeo from '@/components/seo/SaasBurnRateCalculatorSeo';
import PreciousMetalsSeo from '@/components/seo/PreciousMetalsSeo';
import BankStatementConverterSeo from '@/components/seo/BankStatementConverterSeo';
import EmiCalculatorSeo from '@/components/seo/EmiCalculatorSeo';
import GlobalLandedCostCalculatorSeo from '@/components/seo/GlobalLandedCostCalculatorSeo';
import GlobalPaymentValidatorSeo from '@/components/seo/GlobalPaymentValidatorSeo';
import SaasPricingLtvCacModelerSeo from '@/components/seo/SaasPricingLtvCacModelerSeo';
import EInvoiceViewerValidatorSeo from '@/components/seo/EInvoiceViewerValidatorSeo';
import ContractorVsEmployeeSeo from '@/components/seo/ContractorVsEmployeeSeo';
import MortgageCalculatorSeo from '@/components/seo/MortgageCalculatorSeo';
import CompoundInterestSeo from '@/components/seo/CompoundInterestSeo';
import SaProvisionalTaxCalculatorSeo from '@/components/seo/SaProvisionalTaxCalculatorSeo';
import SipCalculatorSeo from '@/components/seo/SipCalculatorSeo';
import TakeHomePayCalculatorSeo from '@/components/seo/TakeHomePayCalculatorSeo';
import SalaryCalculatorSeo from '@/components/seo/SalaryCalculatorSeo';
import CryptoConverterSeo from '@/components/seo/CryptoConverterSeo';
import InvoiceGeneratorSeo from '@/components/seo/InvoiceGeneratorSeo';
import JsonFormatterSeo from '@/components/seo/JsonFormatterSeo';
import McpAiToolSchemaBuilderSeo from '@/components/seo/McpAiToolSchemaBuilderSeo';
import CspSecurityHeadersBuilderSeo from '@/components/seo/CspSecurityHeadersBuilderSeo';
import OpenapiToTypescriptSeo from '@/components/seo/OpenapiToTypescriptSeo';
import SvgOptimizerSeo from '@/components/seo/SvgOptimizerSeo';
import YamlJsonConverterSeo from '@/components/seo/YamlJsonConverterSeo';
import CronExpressionGeneratorSeo from '@/components/seo/CronExpressionGeneratorSeo';
import PasswordGeneratorSeo from '@/components/seo/PasswordGeneratorSeo';
import JsonConverterSeo from '@/components/seo/JsonConverterSeo';
import SqliteExplorerSeo from '@/components/seo/SqliteExplorerSeo';
import Base64EncoderSeo from '@/components/seo/Base64EncoderSeo';
import SqlFormatterSeo from '@/components/seo/SqlFormatterSeo';
import RegexTesterSeo from '@/components/seo/RegexTesterSeo';
import ParquetViewerSeo from '@/components/seo/ParquetViewerSeo';
import PdfMergeSplitSeo from '@/components/seo/PdfMergeSplitSeo';
import BatchInvoiceExtractorSeo from '@/components/seo/BatchInvoiceExtractorSeo';
import PdfScrubberSeo from '@/components/seo/PdfScrubberSeo';
import HarAnalyzerSeo from '@/components/seo/HarAnalyzerSeo';
import ImageToPdfSeo from '@/components/seo/ImageToPdfSeo';
import PdfToWordSeo from '@/components/seo/PdfToWordSeo';
import WordToPdfSeo from '@/components/seo/WordToPdfSeo';
import PdfToExcelSeo from '@/components/seo/PdfToExcelSeo';
import PdfRedlineCompareSeo from '@/components/seo/PdfRedlineCompareSeo';
import ExcelToPdfSeo from '@/components/seo/ExcelToPdfSeo';
import PdfToPptSeo from '@/components/seo/PdfToPptSeo';
import PdfToJpgSeo from '@/components/seo/PdfToJpgSeo';
import PdfCompressorSeo from '@/components/seo/PdfCompressorSeo';
import PdfSignerBatesStudioSeo from '@/components/seo/PdfSignerBatesStudioSeo';
import WebpToJpgPngSeo from '@/components/seo/WebpToJpgPngSeo';
import HeicAvifConverterSeo from '@/components/seo/HeicAvifConverterSeo';
import JwtPasetoSamlDebuggerSeo from '@/components/seo/JwtPasetoSamlDebuggerSeo';
import ImageCompressorSeo from '@/components/seo/ImageCompressorSeo';
import QrGeneratorSeo from '@/components/seo/QrGeneratorSeo';
import LlmsTxtGeneratorSeo from '@/components/seo/LlmsTxtGeneratorSeo';
import LocalBusinessContactSeo from '@/components/seo/LocalBusinessContactSeo';
import TextAnalyzerSeo from '@/components/seo/TextAnalyzerSeo';
import TextCaseConverterSeo from '@/components/seo/TextCaseConverterSeo';
import MetaGeneratorSeo from '@/components/seo/MetaGeneratorSeo';

/**
 * Functional tool component registry.
 * Maps tool slugs and legacy aliases to their interactive UI component.
 */
export const toolComponents: Record<string, ComponentType<Record<string, never>>> = {
  // Finance
  'precious-metals': PreciousMetals,
  'emi-calculator': EmiCalculator,
  'mortgage-calculator': MortgageCalculator,
  'compound-interest': CompoundInterest,
  'sa-provisional-tax-calculator': SaProvisionalTaxCalculator,
  'sars-irp6-calculator': SaProvisionalTaxCalculator, // Optional alias
  'sip-calculator': SipCalculator,
  'take-home-pay-calculator': TakeHomePayCalculator,
  'salary-calculator': SalaryCalculator,
  'crypto-converter': CryptoConverter,
  'currency-converter': CryptoConverter, // Alias
  'invoice-generator': InvoiceGenerator,
  'saas-burn-rate-calculator': SaasBurnRateCalculator,
  'startup-runway-calculator': SaasBurnRateCalculator, // Alias
  'safe-dilution-calculator': SaasBurnRateCalculator, // Alias
  'cap-table-simulator': SaasBurnRateCalculator, // Alias
  'default-alive-calculator': SaasBurnRateCalculator, // Alias
  'burn-multiple-calculator': SaasBurnRateCalculator, // Alias
  'liquidation-preference-calculator': SaasBurnRateCalculator, // Alias
  'contractor-vs-employee-calculator': ContractorVsEmployeeCalculator,
  '1099-vs-w2-calculator': ContractorVsEmployeeCalculator, // Alias
  'w2-to-1099-calculator': ContractorVsEmployeeCalculator, // Alias
  'ir35-calculator': ContractorVsEmployeeCalculator, // Alias
  's-corp-tax-calculator': ContractorVsEmployeeCalculator, // Alias
  't4-vs-incorporated-calculator': ContractorVsEmployeeCalculator, // Alias
  'eor-cost-calculator': ContractorVsEmployeeCalculator, // Alias
  'bank-statement-converter': BankStatementConverter,
  'bank-statement-to-csv': BankStatementConverter, // Alias
  'bank-statement-to-excel': BankStatementConverter, // Alias
  'pdf-bank-statement-to-csv': BankStatementConverter, // Alias
  'bank-statement-to-qbo': BankStatementConverter, // Alias
  'e-invoice-viewer-validator': EInvoiceViewerValidator,
  'ubl-invoice-viewer': EInvoiceViewerValidator, // Alias
  'xrechnung-viewer': EInvoiceViewerValidator, // Alias
  'zugferd-facturx-viewer': EInvoiceViewerValidator, // Alias
  'zatca-xml-validator': EInvoiceViewerValidator, // Alias
  'peppol-invoice-viewer': EInvoiceViewerValidator, // Alias
  'saas-pricing-ltv-cac-modeler': SaasPricingLtvCacModeler,
  'saas-pricing-calculator': SaasPricingLtvCacModeler, // Alias
  'ai-cogs-margin-calculator': SaasPricingLtvCacModeler, // Alias
  'ltv-cac-payback-calculator': SaasPricingLtvCacModeler, // Alias
  'global-iban-swift-vat-routing-validator': GlobalPaymentValidator,
  'iban-validator': GlobalPaymentValidator, // Alias
  'swift-bic-validator': GlobalPaymentValidator, // Alias
  'vat-id-validator': GlobalPaymentValidator, // Alias
  'routing-number-validator': GlobalPaymentValidator, // Alias
  'global-customs-duty-landed-cost-calculator': GlobalLandedCostCalculator,
  'customs-duty-calculator': GlobalLandedCostCalculator, // Alias
  'landed-cost-calculator': GlobalLandedCostCalculator, // Alias
  'import-vat-calculator': GlobalLandedCostCalculator, // Alias

  // Developer
  'json-formatter': JsonFormatter,
  'svg-optimizer': SvgOptimizer,
  'password-generator': PasswordGenerator,
  'json-converter': JsonConverter,
  'base64-encoder': Base64Encoder,
  'sql-formatter': SqlFormatter,
  'regex-tester': RegexTester,
  'parquet-viewer': ParquetViewer,
  'parquet-to-csv': ParquetViewer,
  'avro-viewer': ParquetViewer,
  'avro-to-json': ParquetViewer,
  'avro-to-csv': ParquetViewer,
  'feather-viewer': ParquetViewer,
  'arrow-viewer': ParquetViewer,
  'feather-to-csv': ParquetViewer,
  'har-analyzer': HarAnalyzer,
  'har-viewer': HarAnalyzer, // Alias
  'har-sanitizer': HarAnalyzer, // Alias
  'har-to-k6': HarAnalyzer, // Alias
  'har-to-playwright': HarAnalyzer, // Alias
  'har-to-openapi': HarAnalyzer, // Alias
  'saml-har-analyzer': HarAnalyzer, // Alias 
  'sqlite-viewer': SqliteExplorer,
  'sqlite-browser': SqliteExplorer, // Alias
  'duckdb-viewer': SqliteExplorer, // Alias
  'sqlite-online': SqliteExplorer, // Alias
  'db-file-viewer': SqliteExplorer, // Alias
  'sqlite-erd-generator': SqliteExplorer, // Alias
  'sqlite-to-postgres': SqliteExplorer, // Alias
  'openapi-to-typescript': OpenapiToTypescript,
  'openapi-to-zod': OpenapiToTypescript, // Alias
  'swagger-to-typescript': OpenapiToTypescript, // Alias
  'swagger-to-zod': OpenapiToTypescript, // Alias
  'openapi-mock-generator': OpenapiToTypescript, // Alias
  'openapi-msw-generator': OpenapiToTypescript, // Alias
  'openapi-tanstack-query-generator': OpenapiToTypescript, // Alias
  'jwt-debugger': JwtPasetoSamlDebugger,
  'paseto-debugger': JwtPasetoSamlDebugger, // Alias
  'saml-decoder': JwtPasetoSamlDebugger, // Alias
  'saml-debugger': JwtPasetoSamlDebugger, // Alias
  'jwe-debugger': JwtPasetoSamlDebugger, // Alias
  'jwk-to-pem': JwtPasetoSamlDebugger, // Alias
  'jwt-decoder': JwtPasetoSamlDebugger, // Alias
  'cron-expression-generator': CronExpressionGenerator,
  'cron-generator': CronExpressionGenerator, // Alias
  'crontab-guru': CronExpressionGenerator, // Alias
  'quartz-cron-generator': CronExpressionGenerator, // Alias
  'aws-eventbridge-cron': CronExpressionGenerator, // Alias
  'kubernetes-cronjob-generator': CronExpressionGenerator, // Alias
  'cron-to-systemd': CronExpressionGenerator, // Alias
  'csp-security-headers-builder': CspSecurityHeadersBuilder,
  'csp-generator': CspSecurityHeadersBuilder, // Alias
  'security-headers-generator': CspSecurityHeadersBuilder, // Alias
  'http-security-headers': CspSecurityHeadersBuilder, // Alias
  'csp-evaluator': CspSecurityHeadersBuilder, // Alias
  'mcp-ai-tool-schema-builder': McpAiToolSchemaBuilder,
  'mcp-schema-builder': McpAiToolSchemaBuilder, // Alias
  'ai-tool-schema-generator': McpAiToolSchemaBuilder, // Alias
  'openai-function-schema-builder': McpAiToolSchemaBuilder, // Alias
  'yaml-json-converter': YamlJsonConverter,

  // Document
  'pdf-merge-split': PdfMergeSplit,
  'image-to-pdf': ImageToPdf,
  'pdf-to-word': PdfToWord,
  'pdf-to-docx': PdfToWord, // Alias
  'word-to-pdf': WordToPdf,
  'docx-to-pdf': WordToPdf, // Alias
  'pdf-to-excel': PdfToExcel,
  'pdf-to-xlsx': PdfToExcel, // Alias
  'excel-to-pdf': ExcelToPdf,
  'xlsx-to-pdf': ExcelToPdf, // Alias
  'pdf-to-ppt': PdfToPpt,
  'pdf-to-pptx': PdfToPpt, // Alias
  'pdf-to-powerpoint': PdfToPpt, // Alias
  'pdf-to-jpg': PdfToJpg,
  'pdf-to-png': PdfToJpg, // Alias
  'pdf-to-image': PdfToJpg, // Alias
  'compress-pdf': PdfCompressor,
  'pdf-compressor': PdfCompressor, // Alias
  'reduce-pdf-size': PdfCompressor, // Alias
  'shrink-pdf': PdfCompressor, // Alias
  'compress-pdf-to-100kb': PdfCompressor, // Alias
  'compress-pdf-to-200kb': PdfCompressor, // Alias
  'pdf-scrubber': PdfScrubber,
  'pdf-redactor': PdfScrubber, // Alias -> /document/pdf-redactor
  'pdf-pii-scrubber': PdfScrubber, // Alias -> /document/pdf-pii-scrubber
  'bank-statement-redactor': PdfScrubber, // Alias -> /document/bank-statement-redactor
  'invoice-redactor': PdfScrubber, // Alias -> /document/invoice-redactor
  'redact-pdf': PdfScrubber, // Alias -> /document/redact-pdf
  'pdf-signer-bates-stamper': PdfSignerBatesStudio,
  'sign-pdf': PdfSignerBatesStudio, // Alias
  'pdf-watermark': PdfSignerBatesStudio, // Alias
  'bates-numbering-pdf': PdfSignerBatesStudio, // Alias
  'bates-stamping': PdfSignerBatesStudio, // Alias
  'pdf-exhibit-stamp': PdfSignerBatesStudio, // Alias
  'pdf-digital-signer': PdfSignerBatesStudio, // Alias
  'batch-pdf-invoice-receipt-extractor': BatchInvoiceExtractor,
  'pdf-invoice-to-excel': BatchInvoiceExtractor, // Alias
  'receipt-to-excel': BatchInvoiceExtractor, // Alias
  'pdf-compare': PdfRedlineCompareStudio,
  'pdf-redline-compare': PdfRedlineCompareStudio, // Alias
  'compare-pdf': PdfRedlineCompareStudio, // Alias
  'pdf-visual-diff': PdfRedlineCompareStudio, // Alias

  // Media
  'webp-to-jpg-png': WebpToJpgPng,
  'webp-converter': WebpToJpgPng, // Alias
  'image-compressor': ImageCompressor,
  'heic-to-jpg': HeicAvifConverter,
  'heic-to-png': HeicAvifConverter, // Alias
  'avif-to-jpg': HeicAvifConverter, // Alias
  'avif-to-png': HeicAvifConverter, // Alias
  'heic-converter': HeicAvifConverter, // Alias
  'avif-converter': HeicAvifConverter, // Alias
  'heif-to-jpg': HeicAvifConverter, // Alias

  // SEO & Text
  'qr-generator': QrGenerator,
  'text-analyzer': TextAnalyzer,
  'text-case-converter': TextCaseConverter,
  'case-converter': TextCaseConverter, // Alias
  'meta-generator': MetaGenerator,
  'meta-tags-generator': MetaGenerator, // Alias
  'open-graph-generator': MetaGenerator, // Alias
  'llms-txt-generator': LlmsTxtGenerator,
  'llms-txt-validator': LlmsTxtGenerator,
  'llms-full-txt-generator': LlmsTxtGenerator,
  'ai-robots-txt-generator': LlmsTxtGenerator,
  'ai-crawler-generator': LlmsTxtGenerator,
  'tdmrep-generator': LlmsTxtGenerator,
  'business-contact-finder': LocalBusinessContactFinder,
  'local-business-contact-finder': LocalBusinessContactFinder, // Alias
  'business-email-finder': LocalBusinessContactFinder, // Alias
  'local-lead-extractor': LocalBusinessContactFinder, // Alias
};

/**
 * SEO landing page content registry.
 * Maps tool slugs and legacy aliases to their rich informational landing component.
 */
export const seoComponents: Record<string, ComponentType<Record<string, never>>> = {
  // Finance
  'precious-metals': PreciousMetalsSeo,
  'emi-calculator': EmiCalculatorSeo,
  'mortgage-calculator': MortgageCalculatorSeo,
  'compound-interest': CompoundInterestSeo,
  'sa-provisional-tax-calculator': SaProvisionalTaxCalculatorSeo,
  'sars-irp6-calculator': SaProvisionalTaxCalculatorSeo, // Optional alias
  'sip-calculator': SipCalculatorSeo,
  'take-home-pay-calculator': TakeHomePayCalculatorSeo,
  'salary-calculator': SalaryCalculatorSeo,
  'crypto-converter': CryptoConverterSeo,
  'currency-converter': CryptoConverterSeo, // Alias
  'invoice-generator': InvoiceGeneratorSeo,
  'saas-burn-rate-calculator': SaasBurnRateCalculatorSeo,
  'startup-runway-calculator': SaasBurnRateCalculatorSeo, // Alias
  'safe-dilution-calculator': SaasBurnRateCalculatorSeo, // Alias
  'cap-table-simulator': SaasBurnRateCalculatorSeo, // Alias
  'default-alive-calculator': SaasBurnRateCalculatorSeo, // Alias
  'burn-multiple-calculator': SaasBurnRateCalculatorSeo, // Alias
  'liquidation-preference-calculator': SaasBurnRateCalculatorSeo, // Alias
  'contractor-vs-employee-calculator': ContractorVsEmployeeSeo,
  '1099-vs-w2-calculator': ContractorVsEmployeeSeo, // Alias
  'w2-to-1099-calculator': ContractorVsEmployeeSeo, // Alias
  'ir35-calculator': ContractorVsEmployeeSeo, // Alias
  's-corp-tax-calculator': ContractorVsEmployeeSeo, // Alias
  't4-vs-incorporated-calculator': ContractorVsEmployeeSeo, // Alias
  'eor-cost-calculator': ContractorVsEmployeeSeo, // Alias
  'bank-statement-converter': BankStatementConverterSeo,
  'bank-statement-to-csv': BankStatementConverterSeo, // Alias
  'bank-statement-to-excel': BankStatementConverterSeo, // Alias
  'pdf-bank-statement-to-csv': BankStatementConverterSeo, // Alias
  'bank-statement-to-qbo': BankStatementConverterSeo, // Alias
  'e-invoice-viewer-validator': EInvoiceViewerValidatorSeo,
  'ubl-invoice-viewer': EInvoiceViewerValidatorSeo, // Alias
  'xrechnung-viewer': EInvoiceViewerValidatorSeo, // Alias
  'zugferd-facturx-viewer': EInvoiceViewerValidatorSeo, // Alias
  'zatca-xml-validator': EInvoiceViewerValidatorSeo, // Alias
  'peppol-invoice-viewer': EInvoiceViewerValidatorSeo, // Alias
  'saas-pricing-ltv-cac-modeler': SaasPricingLtvCacModelerSeo,
  'saas-pricing-calculator': SaasPricingLtvCacModelerSeo, // Alias
  'ai-cogs-margin-calculator': SaasPricingLtvCacModelerSeo, // Alias
  'ltv-cac-payback-calculator': SaasPricingLtvCacModelerSeo, // Alias
  'global-iban-swift-vat-routing-validator': GlobalPaymentValidatorSeo,
  'iban-validator': GlobalPaymentValidatorSeo, // Alias
  'swift-bic-validator': GlobalPaymentValidatorSeo, // Alias
  'vat-id-validator': GlobalPaymentValidatorSeo, // Alias
  'routing-number-validator': GlobalPaymentValidatorSeo, // Alias
  'global-customs-duty-landed-cost-calculator': GlobalLandedCostCalculatorSeo,
  'customs-duty-calculator': GlobalLandedCostCalculatorSeo, // Alias
  'landed-cost-calculator': GlobalLandedCostCalculatorSeo, // Alias
  'import-vat-calculator': GlobalLandedCostCalculatorSeo, // Alias

  // Developer
  'json-formatter': JsonFormatterSeo,
  'svg-optimizer': SvgOptimizerSeo,
  'password-generator': PasswordGeneratorSeo,
  'json-converter': JsonConverterSeo,
  'base64-encoder': Base64EncoderSeo,
  'sql-formatter': SqlFormatterSeo,
  'regex-tester': RegexTesterSeo,
  'parquet-viewer': ParquetViewerSeo,
  'parquet-to-csv': ParquetViewerSeo,
  'avro-viewer': ParquetViewerSeo,
  'avro-to-json': ParquetViewerSeo,
  'avro-to-csv': ParquetViewerSeo,
  'feather-viewer': ParquetViewerSeo,
  'arrow-viewer': ParquetViewerSeo,
  'feather-to-csv': ParquetViewerSeo,
  'har-analyzer': HarAnalyzerSeo,
  'har-viewer': HarAnalyzerSeo, // Alias
  'har-sanitizer': HarAnalyzerSeo, // Alias
  'har-to-k6': HarAnalyzerSeo, // Alias
  'har-to-playwright': HarAnalyzerSeo, // Alias
  'har-to-openapi': HarAnalyzerSeo, // Alias
  'saml-har-analyzer': HarAnalyzerSeo, // Alias
  'sqlite-viewer': SqliteExplorerSeo,
  'sqlite-browser': SqliteExplorerSeo, // Alias
  'duckdb-viewer': SqliteExplorerSeo, // Alias
  'sqlite-online': SqliteExplorerSeo, // Alias
  'db-file-viewer': SqliteExplorerSeo, // Alias
  'sqlite-erd-generator': SqliteExplorerSeo, // Alias
  'sqlite-to-postgres': SqliteExplorerSeo, // Alias
  'openapi-to-typescript': OpenapiToTypescriptSeo,
  'openapi-to-zod': OpenapiToTypescriptSeo, // Alias
  'swagger-to-typescript': OpenapiToTypescriptSeo, // Alias
  'swagger-to-zod': OpenapiToTypescriptSeo, // Alias
  'openapi-mock-generator': OpenapiToTypescriptSeo, // Alias
  'openapi-msw-generator': OpenapiToTypescriptSeo, // Alias
  'openapi-tanstack-query-generator': OpenapiToTypescriptSeo, // Alias
  'jwt-debugger': JwtPasetoSamlDebuggerSeo,
  'paseto-debugger': JwtPasetoSamlDebuggerSeo, // Alias
  'saml-decoder': JwtPasetoSamlDebuggerSeo, // Alias
  'saml-debugger': JwtPasetoSamlDebuggerSeo, // Alias
  'jwe-debugger': JwtPasetoSamlDebuggerSeo, // Alias
  'jwk-to-pem': JwtPasetoSamlDebuggerSeo, // Alias
  'jwt-decoder': JwtPasetoSamlDebuggerSeo, // Alias
  'cron-expression-generator': CronExpressionGeneratorSeo,
  'cron-generator': CronExpressionGeneratorSeo, // Alias
  'crontab-guru': CronExpressionGeneratorSeo, // Alias
  'quartz-cron-generator': CronExpressionGeneratorSeo, // Alias
  'aws-eventbridge-cron': CronExpressionGeneratorSeo, // Alias
  'kubernetes-cronjob-generator': CronExpressionGeneratorSeo, // Alias
  'cron-to-systemd': CronExpressionGeneratorSeo, // Alias
  'csp-security-headers-builder': CspSecurityHeadersBuilderSeo,
  'csp-generator': CspSecurityHeadersBuilderSeo, // Alias
  'security-headers-generator': CspSecurityHeadersBuilderSeo, // Alias
  'http-security-headers': CspSecurityHeadersBuilderSeo, // Alias
  'csp-evaluator': CspSecurityHeadersBuilderSeo, // Alias
  'mcp-ai-tool-schema-builder': McpAiToolSchemaBuilderSeo,
  'mcp-schema-builder': McpAiToolSchemaBuilderSeo, // Alias
  'ai-tool-schema-generator': McpAiToolSchemaBuilderSeo, // Alias
  'openai-function-schema-builder': McpAiToolSchemaBuilderSeo, // Alias
  'yaml-json-converter': YamlJsonConverterSeo,

  // Document
  'pdf-merge-split': PdfMergeSplitSeo,
  'image-to-pdf': ImageToPdfSeo,
  'pdf-to-word': PdfToWordSeo,
  'pdf-to-docx': PdfToWordSeo, // Alias
  'word-to-pdf': WordToPdfSeo,
  'docx-to-pdf': WordToPdfSeo, // Alias
  'pdf-to-excel': PdfToExcelSeo,
  'pdf-to-xlsx': PdfToExcelSeo, // Alias
  'excel-to-pdf': ExcelToPdfSeo,
  'xlsx-to-pdf': ExcelToPdfSeo, // Alias
  'pdf-to-ppt': PdfToPptSeo,
  'pdf-to-pptx': PdfToPptSeo, // Alias
  'pdf-to-powerpoint': PdfToPptSeo, // Alias
  'pdf-to-jpg': PdfToJpgSeo,
  'pdf-to-png': PdfToJpgSeo, // Alias
  'pdf-to-image': PdfToJpgSeo, // Alias
  'compress-pdf': PdfCompressorSeo,
  'pdf-compressor': PdfCompressorSeo, // Alias
  'reduce-pdf-size': PdfCompressorSeo, // Alias
  'shrink-pdf': PdfCompressorSeo, // Alias
  'compress-pdf-to-100kb': PdfCompressorSeo, // Alias
  'compress-pdf-to-200kb': PdfCompressorSeo, // Alias
  'pdf-scrubber': PdfScrubberSeo,
  'pdf-redactor': PdfScrubberSeo, // Alias
  'pdf-pii-scrubber': PdfScrubberSeo, // Alias
  'bank-statement-redactor': PdfScrubberSeo, // Alias
  'invoice-redactor': PdfScrubberSeo, // Alias
  'redact-pdf': PdfScrubberSeo, // Alias
  'pdf-signer-bates-stamper': PdfSignerBatesStudioSeo,
  'sign-pdf': PdfSignerBatesStudioSeo, // Alias
  'pdf-watermark': PdfSignerBatesStudioSeo, // Alias
  'bates-numbering-pdf': PdfSignerBatesStudioSeo, // Alias
  'bates-stamping': PdfSignerBatesStudioSeo, // Alias
  'pdf-exhibit-stamp': PdfSignerBatesStudioSeo, // Alias
  'pdf-digital-signer': PdfSignerBatesStudioSeo, // Alias
  'batch-pdf-invoice-receipt-extractor': BatchInvoiceExtractorSeo,
  'pdf-invoice-to-excel': BatchInvoiceExtractorSeo, // Alias
  'receipt-to-excel': BatchInvoiceExtractorSeo, // Alias
  'pdf-compare': PdfRedlineCompareSeo,
  'pdf-redline-compare': PdfRedlineCompareSeo, // Alias
  'compare-pdf': PdfRedlineCompareSeo, // Alias
  'pdf-visual-diff': PdfRedlineCompareSeo, // Alias


  // Media
  'webp-to-jpg-png': WebpToJpgPngSeo,
  'webp-converter': WebpToJpgPngSeo, // Alias
  'image-compressor': ImageCompressorSeo,
  'heic-to-jpg': HeicAvifConverterSeo,
  'heic-to-png': HeicAvifConverterSeo, // Alias
  'avif-to-jpg': HeicAvifConverterSeo, // Alias
  'avif-to-png': HeicAvifConverterSeo, // Alias
  'heic-converter': HeicAvifConverterSeo, // Alias
  'avif-converter': HeicAvifConverterSeo, // Alias
  'heif-to-jpg': HeicAvifConverterSeo, // Alias

  // SEO & Text
  'qr-generator': QrGeneratorSeo,
  'text-analyzer': TextAnalyzerSeo,
  'text-case-converter': TextCaseConverterSeo,
  'case-converter': TextCaseConverterSeo, // Alias
  'meta-generator': MetaGeneratorSeo,
  'meta-tags-generator': MetaGeneratorSeo, // Alias
  'open-graph-generator': MetaGeneratorSeo, // Alias
  'llms-txt-generator': LlmsTxtGeneratorSeo,
  'llms-txt-validator': LlmsTxtGeneratorSeo,
  'llms-full-txt-generator': LlmsTxtGeneratorSeo,
  'ai-robots-txt-generator': LlmsTxtGeneratorSeo,
  'ai-crawler-generator': LlmsTxtGeneratorSeo,
  'tdmrep-generator': LlmsTxtGeneratorSeo,
  'business-contact-finder': LocalBusinessContactSeo,
  'local-business-contact-finder': LocalBusinessContactSeo, // Alias
  'business-email-finder': LocalBusinessContactSeo, // Alias
  'local-lead-extractor': LocalBusinessContactSeo, // Alias
};

/**
 * Retrieve the functional component for a given tool slug.
 */
export function getToolComponent(slug: string): ComponentType<Record<string, never>> | undefined {
  return toolComponents[slug];
}

/**
 * Retrieve the SEO landing content component for a given tool slug.
 */
export function getSeoComponent(slug: string): ComponentType<Record<string, never>> | undefined {
  return seoComponents[slug];
}