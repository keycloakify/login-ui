import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Attribute } from "../src/core/KcContext/KcContext";
import { createGetKcContextMock } from "../src/core/KcContext/getKcContextMock";
import { getUserProfileApi } from "../src/core/userProfileApi/userProfileApi";

const documentDescriptor = Object.getOwnPropertyDescriptor(globalThis, "document");
const mutationObserverDescriptor = Object.getOwnPropertyDescriptor(globalThis, "MutationObserver");

before(() => {
    Object.defineProperty(globalThis, "document", {
        configurable: true,
        value: {
            body: {},
            querySelectorAll: () => []
        }
    });

    Object.defineProperty(globalThis, "MutationObserver", {
        configurable: true,
        value: class {
            observe() {}
            disconnect() {}
        }
    });
});

after(() => {
    for (const [name, descriptor] of [
        ["document", documentDescriptor],
        ["MutationObserver", mutationObserverDescriptor]
    ] as const) {
        if (descriptor === undefined) {
            Reflect.deleteProperty(globalThis, name);
        } else {
            Object.defineProperty(globalThis, name, descriptor);
        }
    }
});

describe("getUserProfileApi", () => {
    for (const inputType of ["multiselect-checkboxes", "multiselect"]) {
        it(`clears and restores a server error when an empty ${inputType} selection changes`, () => {
            const userProfileApi = createUserProfileApi({ name: "acceptTerms", inputType });

            assert.deepEqual(getFieldState(userProfileApi).valueOrValues, []);
            assert.equal(hasServerError(userProfileApi), true);
            assert.equal(userProfileApi.getFormState().isFormSubmittable, false);

            userProfileApi.dispatchFormAction({
                action: "update",
                name: "acceptTerms",
                valueOrValues: ["true"]
            });

            assert.deepEqual(getFieldState(userProfileApi).valueOrValues, ["true"]);
            assert.equal(hasServerError(userProfileApi), false);
            assert.equal(userProfileApi.getFormState().isFormSubmittable, true);

            userProfileApi.dispatchFormAction({
                action: "update",
                name: "acceptTerms",
                valueOrValues: []
            });

            assert.equal(hasServerError(userProfileApi), true);
            assert.equal(userProfileApi.getFormState().isFormSubmittable, false);
        });

        it(`compares the full ${inputType} selection when retaining server errors`, () => {
            const userProfileApi = createUserProfileApi({
                name: "roles",
                inputType,
                values: ["user"]
            });

            assert.deepEqual(getFieldState(userProfileApi).valueOrValues, ["user"]);
            assert.equal(hasServerError(userProfileApi), true);

            userProfileApi.dispatchFormAction({
                action: "update",
                name: "roles",
                valueOrValues: ["user", "admin"]
            });

            assert.equal(hasServerError(userProfileApi), false);
            assert.equal(userProfileApi.getFormState().isFormSubmittable, true);

            userProfileApi.dispatchFormAction({
                action: "update",
                name: "roles",
                valueOrValues: ["user"]
            });

            assert.equal(hasServerError(userProfileApi), true);
            assert.equal(userProfileApi.getFormState().isFormSubmittable, false);
        });
    }

    it("keeps the placeholder and server error behavior for repeated multivalued fields", () => {
        const userProfileApi = createUserProfileApi({ name: "aliases" });

        assert.deepEqual(getFieldState(userProfileApi).valueOrValues, [""]);
        assert.equal(hasServerError(userProfileApi), true);

        userProfileApi.dispatchFormAction({
            action: "update",
            name: "aliases",
            valueOrValues: ["", "another-value"]
        });

        assert.equal(hasServerError(userProfileApi), true);
        assert.equal(userProfileApi.getFormState().isFormSubmittable, false);
    });
});

function createUserProfileApi(params: { name: string; inputType?: string; values?: string[] }) {
    const { name, inputType, values } = params;
    const { getKcContextMock } = createGetKcContextMock({
        kcContextExtension: {},
        kcContextExtensionPerPage: {}
    });

    const kcContext = getKcContextMock({ pageId: "register.ftl" });

    kcContext.locale = undefined;

    kcContext.profile.attributesByName = {
        [name]: {
            name,
            displayName: name,
            required: true,
            readOnly: false,
            multivalued: true,
            values,
            validators: {
                options: { options: ["true", "user", "admin"] }
            },
            annotations: { inputType }
        } satisfies Attribute
    };

    kcContext.messagesPerField.existsError = fieldName => fieldName === name;
    kcContext.messagesPerField.get = fieldName =>
        fieldName === name ? "Server-side validation error." : "";

    return getUserProfileApi({ kcContext, doMakeUserConfirmPassword: false });
}

function getFieldState(userProfileApi: ReturnType<typeof getUserProfileApi>) {
    const { formFieldStates } = userProfileApi.getFormState();

    assert.equal(formFieldStates.length, 1);

    return formFieldStates[0];
}

function hasServerError(userProfileApi: ReturnType<typeof getUserProfileApi>) {
    return getFieldState(userProfileApi).displayableErrors.some(
        ({ source }) => source.type === "server"
    );
}
