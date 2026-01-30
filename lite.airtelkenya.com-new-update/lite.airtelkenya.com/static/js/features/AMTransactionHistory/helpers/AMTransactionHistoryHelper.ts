import { store } from "../../../Redux"

export const getTransactionLabel = (txn: any, type: string) => {
    const serviceTypes = store.getState()?.config?.launchConfig?.amTransactionHistoryConfig?.serviceTypes?.[type];
    const payerName = txn?.payerName
    const payeeName = txn?.payeeName
    let obj = {
        label: txn.transactionType === 'MR' ? payerName ? "RECEIVED_FROM" : "RECEIVED" : payeeName ? "PAID_TO" : "PAID",
        name: (txn.transactionType === 'MR') ? `${payerName ?? ''}` : `${payeeName ?? ''}`
    }

    if (serviceTypes && serviceTypes?.[txn?.serviceType] && serviceTypes?.[txn?.serviceType]?.[txn.entryType])
        obj.label = serviceTypes?.[txn?.serviceType]?.[txn.entryType]

    return obj;
}
