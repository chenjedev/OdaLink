                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Mmiliki
                      </dt>

                      <dd className="mt-1 break-all text-xs font-medium text-slate-700">
                        {shop.owner_email || '-'}
                      </dd>

                      <dd className="mt-1 text-xs text-slate-500">
                        {shop.phone || '-'}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Oda zote
                      </dt>

                      <dd className="mt-1 text-sm font-bold text-slate-900">
                        {shop.orders_count}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Mpango
                      </dt>

                      <dd className="mt-1 text-xs font-semibold text-slate-700">
                        {shop.plan}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Muda wa huduma
                      </dt>

                      <dd
                        className={`mt-1 text-xs font-semibold ${
                          expiry.expired
                            ? 'text-red-600'
                            : expiry.days !== null && expiry.days <= 7
                              ? 'text-amber-600'
                              : 'text-slate-700'
                        }`}
                      >
                        {fmtDate(shop.expires_at)}
                      </dd>

                      <dd className="mt-1 text-[11px] text-slate-500">
                        {expiry.label}
                      </dd>
