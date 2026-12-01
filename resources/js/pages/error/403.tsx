import React from 'react';
import { ErrorView, ErrorViewProps } from './error-view';

export default function Error403Page(props: Partial<ErrorViewProps>) {
    return <ErrorView status={403} {...props} />;
}
