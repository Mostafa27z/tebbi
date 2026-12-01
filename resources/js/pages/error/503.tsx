import React from 'react';
import { ErrorView, ErrorViewProps } from './error-view';

export default function Error503Page(props: Partial<ErrorViewProps>) {
    return <ErrorView status={503} {...props} />;
}
