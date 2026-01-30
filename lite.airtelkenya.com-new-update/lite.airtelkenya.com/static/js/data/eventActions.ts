export const LOAN_EVENTS = {
  TZ: {
    AIRTIME_LOAN: "airtime-loan",
    FULL_PAYMENT: "fullpymt",
    PARTIAL_PAYMENT: "partpymt",
    LOAN_TAB_CLICKED_IN_HOME_PAGE: "airtime_loan_tab_clicked",
    TAB_SCROLLED: "airtime_loan_tab_scrolled",
    REPAY_LOAN_SELECTED: "airtime_loan_re-pay_loan_selected",
    AMOUNT_ENTERED_FULL_PAYMENT: "airtime_loan_amount_entered_full_payment",
    PAYMENT_MODE_SELECT_AM: "paymentmodeselect_AM",
    PAYMENT_AM_PIN_ENTERED: "am_pin_entered",
    PAYMENT_SUCCESSFUL_AM: "paymentsuccessful_AM",
    PAYMENT_FAILED: "paymentfailed",
    PAYMENT_FAILED_AM: "paymentfailed_am",
    PAYMENT_FAIL_AM_INCORRECTPIN: "pymtfail_am_incorrectpin",
    PAYMENT_FAIL_AM_INSUFFICIENTBAL: "pymtfail_am_insufficientbal",
    PAYMENT_FAIL_AM_OTHERS: "pymtfail_am_others",
    AMOUNT_ENTERED_PARTIAL_PAYMENT: "airtime_loan_amount_entered_partial_payment",
    AIRTIME_LOAN_OFFER: "airtime_loan_offer",
    OFFER_SELECTED: "selected",
    OFFER_AMOUNT_SELECTED: "amount_selected",
    OFFER_AMOUNT_CONFIRMS_DETAILS: "amount_confirms_details",
    OFFER_LOAN_SUCCESSFUL: "loan_successful",
    LOAN_TXN_HISTORY_CLICKED: "airtime_loan_txhistory_clicked",
    TRXHISTORY_LANDINGPAGE_VIEWED: "airtime_loan_trxhistory_landingpage_viewed",
    LOAN_TXN_HISTORY_TAB_SELECTED: "airtime_loan_trxhistory_landingpage",

    LOAN_BUY_BUNDLE_AMOUNT_SELECTED:"airtime_loan_bundle_amount_selected",
    LOAN_BUY_AIRTIME_AMOUNT_SELECTED:"airtime_loan_airtime_amount_selected"
  },
  NG: {
    LOAN_TAB_CLICKED_IN_HOME_PAGE: "clsloan_tab_clicked",
    SELECTED_AIRTIME_BORROW_CATEGORIES: "clsloan_borrow_airtime_selected",
    LOAN_BUY_AIRTIME_PRODUCT_LOAD_SUCCESS: "buy_airtime_clsloan_homescr_loaded",
    LOAN_BUY_AIRTIME_PRODUCT_LOAD_FAILED: "buy_airtime_clsloan_homescr_failed",
    LOAN_BUY_AIRTIME_AMOUNT_SELECTED: "buy_airtime_clsloan_amount_selected",
    LOAN_BUY_AIRTIME_AMOUNT_CONFIRM: "buy_airtime_clsloan_amount_confirmed",
    LOAN_BUY_AIRTIME_AMOUNT_CONFIRM_CANCELED: "buy_airtime_clsloan_amount_cancelled",
    LOAN_BUY_AIRTIME_PAYMENT_SUCCESS: "buy_airtime_paymentsuccessful_clsloan",
    LOAN_BUY_AIRTIME_PAYMENT_FAILED: "buy_airtime_paymentfailed_clsloan",

    SELECTED_DATA_BORROW_CATEGORIES: "clsloan_borrow_data_selected",
    LOAN_BUY_BUNDLE_PRODUCT_LOAD_SUCCESS: "buy_bndl_clsloan_homescr_loaded",
    LOAN_BUY_BUNDLE_PRODUCT_LOAD_FAILED: "buy_bndl_clsloan_homescr_failed",
    LOAN_BUY_BUNDLE_AMOUNT_SELECTED: "buy_bndl_clsloan_amount_selected",
    LOAN_BUY_BUNDLE_AMOUNT_CONFIRM: "buy_bndl_clsloan_amount_confirmed",
    LOAN_BUY_BUNDLE_AMOUNT_CONFIRM_CANCELED: "buy_bndl_clsloan_amount_cancelled",
    LOAN_BUY_BUNDLE_PAYMENT_SUCCESS: "buy_bndl_paymentsuccessful_clsloan",
    LOAN_BUY_BUNDLE_PAYMENT_FAILED: "buy_bndl_paymentfailed_clsloan",

    LOAN_TXN_HISTORY_CLICKED: "cls_loan_txhistory_clicked",
    LOAN_TXN_HISTORY_SCROLL: "cls_loan_trxhistory_landingpage_scrolled",
    LOAN_TXN_HISTORY_TAB_SELECTED: "cls_loan_trxhistory_landingpage",

    LOAN_BUY_AIRTIME_PAYMENT_MODE_LOAN_SELECTED:"buy_airtime_paymentmodeselected_clsloan",
    LOAN_BUY_BUNDLE_PAYMENT_MODE_LOAN_SELECTED:"buy_bndl_paymentmodeselected_clsloan"

  }
}

export const LANDING_PAGE_EVENTS = {
  USER_ENTERS_MSISDN: "user_msisdn_entered_to_get_applite_link",
  APP_LITE_LINK_SENDS_SUCCESS: "app_lite_link_sends_success",
  APP_LITE_LINK_SENDS_FAILED: "app_lite_link_sends_failed",
  USER_REDIRECT_FROM: "user_redirects_from_"
}

export const PAYBILL_EVENTS = {
  PAYBILL: "paybill",
  PAY_BILL: "pay_bill",
  NAME_NUMBER_ENTERED: "paybill_name_number_entered",
  NAME_NUMBER_VALID: "paybill_name_number_valid",
  NAME_NUMBER_INVALID: "paybill_name_number_invalid",
  NEXT_CLICKED: "next_clicked",
  DETAILS_CONTINUE_CLICKED: "details_continue_clicked",
  DETAILS_CLOSE_CLICKED: "details_close_clicked",
  PIN_ENTERED: "pin_entered",
  TRANSACTION_SUCCESSFUL: "payment_success",
  TRANSACTION_INPROGRESS: "payment_inprogress",
  TRANSACTION_FAILED: "payment_failed",
  TRANSACTION_FAILED_INCORRECT_PIN: "payment_failed_incorrect_pin",
  TRANSACTION_FAILED_INSUFFICIENT_BAL: "payment_failed_insufficient_balance",

  CATEGORY_SELECTED: "category_selected",
  FAVROUTE_SELECTED: "favourite_selected",
  LOOKUP_CALLED: "lookup_called",
  BILLER_SELECTED: "biller_selected",
  SUB_BILLER_SELECTED: "sub_biller_selected",
  BILLER_FLOW_SEQ: "biller_flow_seq",
}

export const DASHBOARD_EVENTS = {
  BESTSELLER_VIEW_ALL_CLICKED: "bestSeller_view_all_clicked"
}


export const LOAN_EVENTS_CONST={
  LOAN_TAB_CLICKED_IN_HOME_PAGE: "LOAN_TAB_CLICKED_IN_HOME_PAGE",
    SELECTED_AIRTIME_BORROW_CATEGORIES: "SELECTED_AIRTIME_BORROW_CATEGORIES",
    LOAN_BUY_AIRTIME_PRODUCT_LOAD_SUCCESS: "LOAN_BUY_AIRTIME_PRODUCT_LOAD_SUCCESS",
    LOAN_BUY_AIRTIME_PRODUCT_LOAD_FAILED: "LOAN_BUY_AIRTIME_PRODUCT_LOAD_FAILED",
    LOAN_BUY_AIRTIME_AMOUNT_SELECTED: "LOAN_BUY_AIRTIME_AMOUNT_SELECTED",
    LOAN_BUY_AIRTIME_AMOUNT_CONFIRM: "LOAN_BUY_AIRTIME_AMOUNT_CONFIRM",
    LOAN_BUY_AIRTIME_AMOUNT_CONFIRM_CANCELED: "LOAN_BUY_AIRTIME_AMOUNT_CONFIRM_CANCELED",
    LOAN_BUY_AIRTIME_PAYMENT_SUCCESS: "LOAN_BUY_AIRTIME_PAYMENT_SUCCESS",
    LOAN_BUY_AIRTIME_PAYMENT_FAILED: "LOAN_BUY_AIRTIME_PAYMENT_FAILED",

    SELECTED_DATA_BORROW_CATEGORIES: "SELECTED_DATA_BORROW_CATEGORIES",
    LOAN_BUY_BUNDLE_PRODUCT_LOAD_SUCCESS: "LOAN_BUY_BUNDLE_PRODUCT_LOAD_SUCCESS",
    LOAN_BUY_BUNDLE_PRODUCT_LOAD_FAILED: "LOAN_BUY_BUNDLE_PRODUCT_LOAD_FAILED",
    LOAN_BUY_BUNDLE_AMOUNT_SELECTED: "LOAN_BUY_BUNDLE_AMOUNT_SELECTED",
    LOAN_BUY_BUNDLE_AMOUNT_CONFIRM: "LOAN_BUY_BUNDLE_AMOUNT_CONFIRM",
    LOAN_BUY_BUNDLE_AMOUNT_CONFIRM_CANCELED: "LOAN_BUY_BUNDLE_AMOUNT_CONFIRM_CANCELED",
    LOAN_BUY_BUNDLE_PAYMENT_SUCCESS: "LOAN_BUY_BUNDLE_PAYMENT_SUCCESS",
    LOAN_BUY_BUNDLE_PAYMENT_FAILED: "LOAN_BUY_BUNDLE_PAYMENT_FAILED",

    LOAN_TXN_HISTORY_CLICKED: "LOAN_TXN_HISTORY_CLICKED",
    LOAN_TXN_HISTORY_SCROLL: "LOAN_TXN_HISTORY_SCROLL",
    LOAN_TXN_HISTORY_TAB_SELECTED: "LOAN_TXN_HISTORY_TAB_SELECTED",
  
    LOAN_BUY_AIRTIME_PAYMENT_MODE_LOAN_SELECTED:"LOAN_BUY_AIRTIME_PAYMENT_MODE_LOAN_SELECTED",
    LOAN_BUY_BUNDLE_PAYMENT_MODE_LOAN_SELECTED:"LOAN_BUY_BUNDLE_PAYMENT_MODE_LOAN_SELECTED"

}