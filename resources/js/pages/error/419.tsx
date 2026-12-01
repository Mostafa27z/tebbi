import React from 'react';
import { ErrorView, ErrorViewProps } from './error-view';

export default function Error419Page(props: Partial<ErrorViewProps>) {
    return <ErrorView status={419} {...props} />;
}
